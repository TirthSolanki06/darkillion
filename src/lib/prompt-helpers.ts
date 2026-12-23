import type { Category, CuratedAnswer, Difficulty, PromptDef, TierId } from './types';

export function a(
  text: string,
  tier: TierId,
  darkness: number,
  relevance: number,
  quip?: string,
  aliases?: string[]
): CuratedAnswer {
  return {
    text: text.toLowerCase().trim(),
    tier,
    darkness,
    relevance,
    ...(quip ? { quip } : {}),
    ...(aliases && aliases.length > 0
      ? { aliases: aliases.map((x) => x.toLowerCase().trim()) }
      : {}),
  };
}

export function p(
  id: string,
  text: string,
  category: Category,
  difficulty: Difficulty,
  relevanceTags: string[],
  answers: CuratedAnswer[]
): PromptDef {
  return {
    id,
    text,
    category,
    difficulty,
    relevanceTags: relevanceTags.map((t) => t.toLowerCase()),
    answers,
  };
}
