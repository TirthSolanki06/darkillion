import { PROMPTS_PACK_1 } from './prompts-pack-1';
import { PROMPTS_PACK_2 } from './prompts-pack-2';
import { PROMPTS_PACK_3 } from './prompts-pack-3';
import { PROMPTS_PACK_4 } from './prompts-pack-4';
import { PROMPTS_PACK_5 } from './prompts-pack-5';
import { TIER_ORDER } from './tiers';
import type { Category, PromptAutopsy, PromptDef, PublicPrompt, TierId } from './types';

export const ALL_PROMPTS: PromptDef[] = [
  ...PROMPTS_PACK_1,
  ...PROMPTS_PACK_2,
  ...PROMPTS_PACK_3,
  ...PROMPTS_PACK_4,
  ...PROMPTS_PACK_5,
];

const PROMPT_BY_ID = new Map<string, PromptDef>();
for (const prompt of ALL_PROMPTS) {
  PROMPT_BY_ID.set(prompt.id, prompt);
}

export const TOTAL_PROMPT_COUNT = ALL_PROMPTS.length;

export function getPromptById(id: string): PromptDef | undefined {
  return PROMPT_BY_ID.get(id);
}

export function getAllCategories(): Category[] {
  const seen = new Set<Category>();
  for (const p of ALL_PROMPTS) {
    seen.add(p.category);
  }
  return Array.from(seen);
}

export function toPublicPrompt(prompt: PromptDef): PublicPrompt {
  return {
    id: prompt.id,
    text: prompt.text,
    category: prompt.category,
    difficulty: prompt.difficulty,
  };
}

export function toPromptAutopsy(prompt: PromptDef): PromptAutopsy {
  // Pick one vivid representative per tier if available, sorted VANILLA -> ABYSSAL
  const byTier = new Map<TierId, PromptDef['answers']>();
  for (const ans of prompt.answers) {
    const arr = byTier.get(ans.tier) ?? [];
    arr.push(ans);
    byTier.set(ans.tier, arr);
  }

  const examples: PromptAutopsy['examples'] = [];
  for (const tier of TIER_ORDER) {
    const list = byTier.get(tier);
    if (!list || list.length === 0) continue;
    // Pick up to 2 examples for key contrast tiers (VANILLA, MORBID, BLEAK, VICIOUS, ABYSSAL)
    const maxForTier = tier === 'ABYSSAL' || tier === 'VANILLA' ? 2 : 1;
    for (const item of list.slice(0, maxForTier)) {
      examples.push({
        tier: item.tier,
        text: item.text,
        darkness: item.darkness,
        relevance: item.relevance,
        quip: item.quip,
      });
    }
  }

  return {
    id: prompt.id,
    text: prompt.text,
    category: prompt.category,
    difficulty: prompt.difficulty,
    examples,
  };
}

/** Shuffle helper (Fisher-Yates) */
function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Deals `count` non-repeating prompts with strong category variety.
 * Excludes IDs in `excludeIds`. Only recycles if the player has literally exhausted
 * the entire 250+ prompt bank!
 */
export function selectDivePrompts(
  count: number,
  excludeIds: string[] = []
): { prompts: PromptDef[]; recycled: boolean } {
  const excluded = new Set(excludeIds);
  let pool = ALL_PROMPTS.filter((p) => !excluded.has(p.id));
  let recycled = false;

  if (pool.length < count) {
    recycled = true;
    const remainder = shuffle(pool);
    const needed = count - remainder.length;
    const usedIds = new Set(remainder.map((p) => p.id));
    const refill = shuffle(ALL_PROMPTS.filter((p) => !usedIds.has(p.id))).slice(0, needed);
    return { prompts: [...remainder, ...refill], recycled };
  }

  pool = shuffle(pool);
  const chosen: PromptDef[] = [];
  const chosenCategories = new Set<string>();

  // First pass: maximize category diversity (no duplicate category in one 7-prompt dive)
  for (const prompt of pool) {
    if (chosen.length >= count) break;
    if (!chosenCategories.has(prompt.category)) {
      chosen.push(prompt);
      chosenCategories.add(prompt.category);
    }
  }

  // Second pass: top up if needed (e.g., if a room has >20 prompts)
  if (chosen.length < count) {
    const chosenIds = new Set(chosen.map((p) => p.id));
    for (const prompt of pool) {
      if (chosen.length >= count) break;
      if (!chosenIds.has(prompt.id)) {
        chosen.push(prompt);
        chosenIds.add(prompt.id);
      }
    }
  }

  return { prompts: chosen, recycled };
}
