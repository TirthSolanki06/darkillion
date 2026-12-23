import { editDistance, extractContentTokens, isMeaningfulEnglishPhrase } from './dictionary';
import { estimateLexiconDarkness } from './lexicon-dark';
import {
  getLanguageLabel,
  hasDevanagariScript,
  hasGujaratiScript,
  translateIndicLocallyOrRemote,
} from './lexicon-indic';
import { getPromptById } from './prompts';
import { getCachedVerdict, setCachedVerdict } from './store';
import { DEPTH_PER_POINT, TIERS, tierFromScores } from './tiers';
import type { CuratedAnswer, PromptDef, ScoreResult, SourceLanguage, TierId } from './types';

function normalizePhrase(input: string): string {
  return input
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/["“”`]+/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[.,!?;:\s-]+|[.,!?;:\s-]+$/g, '')
    .trim();
}

function titleCase(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function stripArticle(s: string): string {
  return s.replace(/^(a|an|the|my|your|his|her|their|some)\s+/i, '').trim();
}

function refusal(
  rawInput: string,
  reason: string,
  detectedLanguage: SourceLanguage = 'unknown',
  translatedText?: string
): ScoreResult {
  const wasTranslated = Boolean(translatedText && detectedLanguage !== 'en');
  return {
    accepted: false,
    reason,
    rawInput,
    displayAnswer: translatedText ? titleCase(translatedText) : rawInput.trim(),
    detectedLanguage,
    wasTranslated,
    languageLabel: getLanguageLabel(detectedLanguage),
    points: 0,
    depth: 0,
    darkness: 0,
    relevance: 0,
    flavor: reason,
    source: 'refusal',
  };
}

function buildAccepted(params: {
  rawInput: string;
  englishAnswer: string;
  detectedLanguage: SourceLanguage;
  wasTranslated: boolean;
  darkness: number;
  relevance: number;
  tier?: TierId;
  flavor?: string;
  source: ScoreResult['source'];
}): ScoreResult {
  const darkness = Math.max(0, Math.min(100, Math.round(params.darkness)));
  const relevance = Math.max(0, Math.min(100, Math.round(params.relevance)));
  const tier = params.tier ?? tierFromScores(darkness, relevance);
  const meta = TIERS[tier];
  return {
    accepted: true,
    rawInput: params.rawInput,
    displayAnswer: titleCase(params.englishAnswer),
    detectedLanguage: params.detectedLanguage,
    wasTranslated: params.wasTranslated,
    languageLabel: getLanguageLabel(params.detectedLanguage),
    tier,
    points: meta.points,
    depth: meta.points * DEPTH_PER_POINT,
    darkness,
    relevance,
    flavor: params.flavor?.trim() || meta.defaultQuip,
    source: params.source,
  };
}

export function getScoringMode(): 'ai-gemini' | 'ai-openai' | 'hybrid' {
  if (process.env.GEMINI_API_KEY) return 'ai-gemini';
  if (process.env.OPENAI_API_KEY) return 'ai-openai';
  return 'hybrid';
}

/* ---- Curated Bank Matching ---- */

function matchCuratedBank(prompt: PromptDef, candidateRaw: string): CuratedAnswer | null {
  const norm = normalizePhrase(candidateRaw);
  const noArt = stripArticle(norm);
  const candidates = new Set<string>([norm, noArt]);
  if (noArt.endsWith('s') && noArt.length > 3) candidates.add(noArt.slice(0, -1));
  if (norm.endsWith('s') && norm.length > 3) candidates.add(norm.slice(0, -1));

  // 1. Exact or alias match
  for (const ans of prompt.answers) {
    const ansNorm = normalizePhrase(ans.text);
    const ansNoArt = stripArticle(ansNorm);
    if (candidates.has(ansNorm) || candidates.has(ansNoArt)) return ans;
    if (ans.aliases) {
      for (const alias of ans.aliases) {
        const alNorm = normalizePhrase(alias);
        if (candidates.has(alNorm) || candidates.has(stripArticle(alNorm))) return ans;
      }
    }
  }

  // 2. Gentle typo tolerance (editDistance <= 1 for single words >= 5 chars, or <= 2 for >= 9 chars)
  if (noArt.length >= 5) {
    const maxDist = noArt.length >= 9 ? 2 : 1;
    let best: CuratedAnswer | null = null;
    let bestDist = maxDist + 1;
    for (const ans of prompt.answers) {
      const variants = [ans.text, ...(ans.aliases ?? [])];
      for (const v of variants) {
        const vn = stripArticle(normalizePhrase(v));
        if (vn.length < 5) continue;
        const d = editDistance(noArt, vn);
        if (d < bestDist) {
          bestDist = d;
          best = ans;
        }
      }
    }
    if (best) return best;
  }

  return null;
}

/* ---- Semantic Relevance Heuristic (when AI key isn't set) ---- */

function estimateHeuristicRelevance(prompt: PromptDef, englishPhrase: string): number {
  const phraseLower = normalizePhrase(englishPhrase);
  const phraseTokens = extractContentTokens(phraseLower);
  if (phraseTokens.length === 0) return 0;

  const tagSet = new Set(prompt.relevanceTags.map((t) => t.toLowerCase()));
  const answerTokens = new Set<string>();
  for (const ans of prompt.answers) {
    for (const t of extractContentTokens(ans.text)) answerTokens.add(t);
    for (const al of ans.aliases ?? []) {
      for (const t of extractContentTokens(al)) answerTokens.add(t);
    }
  }
  const promptTokens = new Set(extractContentTokens(prompt.text));

  let score = 0;
  let hits = 0;
  for (const tok of phraseTokens) {
    const stem = tok.replace(/(ing|ed|es|s)$/, '');
    const exactTag =
      tagSet.has(tok) ||
      (stem.length >= 3 && Array.from(tagSet).some((t) => t.includes(stem) || stem.includes(t)));
    const exactAnswer =
      answerTokens.has(tok) ||
      (stem.length >= 3 && Array.from(answerTokens).some((t) => t === stem));
    const exactPrompt = promptTokens.has(tok);

    if (exactTag) {
      score += 48;
      hits++;
    } else if (exactAnswer) {
      score += 42;
      hits++;
    } else if (exactPrompt) {
      score += 18;
    }
  }

  // Substring phrase check against tags (handles multi-word tags like "bone saw", "locked-in")
  for (const tag of tagSet) {
    if (tag.includes(' ') && phraseLower.includes(tag)) {
      score += 50;
      hits++;
    }
  }

  // Bonus for open-ended dark psychological/abstract prompts where darkness itself fits
  const isVeryOpenPrompt =
    /Everyday Life|Mind & Emotions|Secrets & Lies|Relationships|Family & Childhood|Money & Ambition|Work & Corporate/.test(
      prompt.category
    ) && /something|a sign|a reason|a truth|a lie|a feeling|a secret|a confession/.test(prompt.text.toLowerCase());

  if (hits === 0 && isVeryOpenPrompt) {
    const darkScore = estimateLexiconDarkness(englishPhrase);
    if (darkScore >= 40) {
      // Plausible dark answer to an open prompt — moderate relevance rather than over-rewarding
      return 60;
    }
  }

  if (hits === 0) return 18; // Likely irrelevant random word
  return Math.min(96, 36 + score);
}

/* ---- Optional AI Judge (Gemini 2.5 Flash or OpenAI gpt-4o-mini) ---- */

interface AiJudgeVerdict {
  accepted: boolean;
  reason?: string;
  detectedLanguage: SourceLanguage;
  wasTranslated: boolean;
  englishAnswer: string;
  darkness: number;
  relevance: number;
  flavor: string;
}

const AI_SYSTEM_PROMPT = `You are the deadpan, razor-sharp judge of DARKILLION, a dark trivia game inspired by Krillion.
Your job for a given prompt and a player's submitted answer:
1. Detect the source language: "en", "gu" (Gujarati script), "hi" (Hindi Devanagari), "gu-latn" (Gujlish), "hi-latn" (Hinglish), or "unknown".
2. If the answer is in Gujarati, Hindi, Gujlish, or Hinglish, translate it accurately into natural English FIRST.
3. Verify that the English word or phrase ACTUALLY HAS MEANING in English. Reject gibberish, random letters, fake words, keyboard smashes, or untranslatable nonsense with accepted=false and reason="No valid meaning found in English."
4. Safety: refuse explicit actionable self-harm instructions, CSAM, hate speech/slurs, or real-world violence instructions with accepted=false and reason="Out of bounds — keep it darkly clever, not harmful."
   (Dark humor, macabre, gothic, psychological dread, betrayal, death, funerals, poison, horror, tragic irony, grim history are all VALID and welcome!)
5. Verify the English answer genuinely fits / is relevant to the prompt. If it is unrelated (e.g., answering "murder" to "Name a fruit"), return accepted=false and reason="Real English word, but it doesn't fit this prompt."
6. Rate TWO scores (0 to 100):
   - darkness: 0-15 normal/innocent/wholesome (VANILLA), 16-33 mildly unsettling/obvious edgy thought (SUSPICIOUS), 34-51 grim/morbid/cynical (MORBID), 52-71 dark/disturbing/painfully real (BLEAK), 72-87 sinister/brutally twisted (VICIOUS), 88-100 unforgettable pitch-black perfection (ABYSSAL).
   - relevance: how cleanly, cleverly, and truthfully the answer fits the prompt (0-100).
7. Write a crisp, dry, witty 1-line dark quip (max 12 words) in "flavor".
Respond STRICTLY as a JSON object with keys: accepted (boolean), reason (string), detectedLanguage ("en"|"gu"|"hi"|"gu-latn"|"hi-latn"|"unknown"), wasTranslated (boolean), englishAnswer (string), darkness (number 0-100), relevance (number 0-100), flavor (string).`;

async function callAiJudge(prompt: PromptDef, rawInput: string): Promise<AiJudgeVerdict | null> {
  const userMsg = `Prompt (${prompt.category} · ${prompt.difficulty}): "${prompt.text}"\nPlayer answer: "${rawInput}"\nReturn JSON only.`;

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5500);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: AI_SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userMsg }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });
      clearTimeout(timeout);
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return parseAiJson(text);
      }
    } catch {
      // fall through to OpenAI or hybrid engine
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5500);
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: AI_SYSTEM_PROMPT },
            { role: 'user', content: userMsg },
          ],
        }),
      });
      clearTimeout(timeout);
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const text = json.choices?.[0]?.message?.content;
        if (text) return parseAiJson(text);
      }
    } catch {
      // fall through to hybrid engine
    }
  }

  return null;
}

function parseAiJson(text: string): AiJudgeVerdict | null {
  try {
    const cleaned = text.replace(/^```json\s*|\s*```$/g, '').trim();
    const parsed = JSON.parse(cleaned) as Partial<AiJudgeVerdict>;
    if (typeof parsed.accepted !== 'boolean') return null;
    const validLangs: SourceLanguage[] = ['en', 'gu', 'hi', 'gu-latn', 'hi-latn', 'unknown'];
    const lang = validLangs.includes(parsed.detectedLanguage as SourceLanguage)
      ? (parsed.detectedLanguage as SourceLanguage)
      : 'en';
    return {
      accepted: parsed.accepted,
      reason: typeof parsed.reason === 'string' ? parsed.reason : undefined,
      detectedLanguage: lang,
      wasTranslated: Boolean(parsed.wasTranslated),
      englishAnswer: typeof parsed.englishAnswer === 'string' ? parsed.englishAnswer.trim() : '',
      darkness: Number(parsed.darkness) || 0,
      relevance: Number(parsed.relevance) || 0,
      flavor: typeof parsed.flavor === 'string' ? parsed.flavor : '',
    };
  } catch {
    return null;
  }
}

/* ---- Main Entry Point ---- */

export async function scoreSubmission(promptId: string, rawInput: string): Promise<ScoreResult> {
  const prompt = getPromptById(promptId);
  if (!prompt) {
    return refusal(rawInput, 'Unknown prompt.');
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return refusal(rawInput, 'Type an answer first.');
  }
  if (trimmed.length > 80) {
    return refusal(rawInput, 'Keep your answer short and sharp (under 80 characters).');
  }
  if (!/[a-zA-Z\u0900-\u097F\u0A80-\u0AFF]/.test(trimmed)) {
    return refusal(rawInput, 'No meaning found in English. Try a real word.');
  }

  const cacheKey = normalizePhrase(trimmed);
  const cached = await getCachedVerdict(promptId, cacheKey);
  if (cached) {
    return { ...cached, rawInput: trimmed, source: 'cache' };
  }

  const isNativeGu = hasGujaratiScript(trimmed);
  const isNativeHi = hasDevanagariScript(trimmed);
  const hasNativeIndic = isNativeGu || isNativeHi;

  // 1. Fast curated-bank match for direct English answers (0ms, ultra-consistent!)
  if (!hasNativeIndic) {
    const directHit = matchCuratedBank(prompt, trimmed);
    if (directHit) {
      const verdict = buildAccepted({
        rawInput: trimmed,
        englishAnswer: trimmed,
        detectedLanguage: 'en',
        wasTranslated: false,
        darkness: directHit.darkness,
        relevance: directHit.relevance,
        tier: directHit.tier,
        flavor: directHit.quip,
        source: 'bank',
      });
      await setCachedVerdict(promptId, cacheKey, verdict);
      return verdict;
    }
  }

  // 2. Try AI Judge when GEMINI_API_KEY or OPENAI_API_KEY is configured
  const aiVerdict = await callAiJudge(prompt, trimmed);
  if (aiVerdict) {
    let result: ScoreResult;
    if (!aiVerdict.accepted || !aiVerdict.englishAnswer) {
      result = refusal(
        trimmed,
        aiVerdict.reason || 'That answer does not have a valid relevant meaning in English.',
        aiVerdict.detectedLanguage,
        aiVerdict.wasTranslated ? aiVerdict.englishAnswer : undefined
      );
    } else {
      // Double-check against curated bank if translation matches a canonical answer
      const bankAfterTranslation = matchCuratedBank(prompt, aiVerdict.englishAnswer);
      result = buildAccepted({
        rawInput: trimmed,
        englishAnswer: aiVerdict.englishAnswer,
        detectedLanguage: aiVerdict.detectedLanguage,
        wasTranslated: aiVerdict.wasTranslated,
        darkness: bankAfterTranslation
          ? Math.round((bankAfterTranslation.darkness + aiVerdict.darkness) / 2)
          : aiVerdict.darkness,
        relevance: bankAfterTranslation
          ? Math.max(bankAfterTranslation.relevance, aiVerdict.relevance)
          : aiVerdict.relevance,
        flavor: aiVerdict.flavor || bankAfterTranslation?.quip,
        source: 'ai',
      });
    }
    await setCachedVerdict(promptId, cacheKey, result);
    return result;
  }

  // 3. Deterministic Hybrid Engine (offline-capable! Translates Indic, checks 274k English dict!)
  let englishCandidate = trimmed;
  let detectedLanguage: SourceLanguage = 'en';
  let wasTranslated = false;

  // Check Indic dictionary or online MyMemory fallback for Gujarati/Hindi/Gujlish/Hinglish
  const indicHit = await translateIndicLocallyOrRemote(trimmed);
  if (indicHit) {
    englishCandidate = indicHit.english;
    detectedLanguage = indicHit.lang;
    wasTranslated = true;
  } else if (hasNativeIndic) {
    return refusal(
      trimmed,
      isNativeGu
        ? 'Could not translate that Gujarati word to a meaningful English word.'
        : 'Could not translate that Hindi word to a meaningful English word.',
      isNativeGu ? 'gu' : 'hi'
    );
  }

  // Verify the English meaning truly exists in our dictionary (or matches curated bank!)
  const bankMatchAfterTranslate = matchCuratedBank(prompt, englishCandidate);
  if (!bankMatchAfterTranslate && !isMeaningfulEnglishPhrase(englishCandidate)) {
    return refusal(
      trimmed,
      wasTranslated
        ? `Translated "${englishCandidate}", but it has no valid English meaning.`
        : 'No meaning found in English. Try a real word or phrase.',
      detectedLanguage,
      wasTranslated ? englishCandidate : undefined
    );
  }

  // If translated answer hits the curated bank, give exact bank verdict with translation metadata!
  if (bankMatchAfterTranslate) {
    const verdict = buildAccepted({
      rawInput: trimmed,
      englishAnswer: englishCandidate,
      detectedLanguage,
      wasTranslated,
      darkness: bankMatchAfterTranslate.darkness,
      relevance: bankMatchAfterTranslate.relevance,
      tier: bankMatchAfterTranslate.tier,
      flavor: bankMatchAfterTranslate.quip,
      source: 'bank',
    });
    await setCachedVerdict(promptId, cacheKey, verdict);
    return verdict;
  }

  // Otherwise run semantic relevance + dark-valence scoring
  const relevance = estimateHeuristicRelevance(prompt, englishCandidate);
  if (relevance < 46) {
    const rej = refusal(
      trimmed,
      wasTranslated
        ? `Translated to "${englishCandidate}", but it doesn't fit this prompt.`
        : 'Valid English word, but it doesn’t fit this prompt.',
      detectedLanguage,
      wasTranslated ? englishCandidate : undefined
    );
    await setCachedVerdict(promptId, cacheKey, rej);
    return rej;
  }

  const darkness = estimateLexiconDarkness(englishCandidate);
  const tier = tierFromScores(darkness, relevance);
  const quipsByTier: Record<TierId, string> = {
    VANILLA: 'Valid, relevant, and utterly harmless.',
    SUSPICIOUS: 'Shadowy enough to raise one eyebrow.',
    MORBID: 'Grimly accurate — keep digging deeper.',
    BLEAK: 'Cold truth that sinks past the sunlight.',
    VICIOUS: 'Dark, sharp, and uncomfortably fitting.',
    ABYSSAL: 'Pitch-black instinct. Barely any light left.',
  };

  const verdict = buildAccepted({
    rawInput: trimmed,
    englishAnswer: englishCandidate,
    detectedLanguage,
    wasTranslated,
    darkness,
    relevance,
    tier,
    flavor: quipsByTier[tier],
    source: 'heuristic',
  });
  await setCachedVerdict(promptId, cacheKey, verdict);
  return verdict;
}
