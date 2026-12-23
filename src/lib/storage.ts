'use client';

import { generateCodename } from './tiers';
import type { PlayerProfile } from './types';

const STORAGE_KEY = 'darkillion-profile-v1';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `d_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function defaultProfile(): PlayerProfile {
  return {
    id: createId(),
    codename: generateCodename(),
    skinId: 'pale-krill',
    unlockedSkins: ['pale-krill'],
    tokens: 0,
    bestDepth: 0,
    totalDives: 0,
    totalPromptsAnswered: 0,
    abyssalHits: 0,
    translationsUsed: 0,
    seenPromptIds: [],
    soundEnabled: true,
  };
}

export function loadProfile(): PlayerProfile {
  if (typeof window === 'undefined') return defaultProfile();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = defaultProfile();
      saveProfile(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const base = defaultProfile();
    return {
      ...base,
      ...parsed,
      id: parsed.id || base.id,
      codename: (parsed.codename || base.codename).slice(0, 22),
      unlockedSkins:
        Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
          ? Array.from(new Set(['pale-krill', ...parsed.unlockedSkins]))
          : ['pale-krill'],
      seenPromptIds: Array.isArray(parsed.seenPromptIds) ? parsed.seenPromptIds : [],
    };
  } catch {
    return defaultProfile();
  }
}

export function saveProfile(profile: PlayerProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota errors
  }
}
