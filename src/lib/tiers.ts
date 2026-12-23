import type { SkinDef, TierId, TierMeta } from './types';

export const STANDARD_PROMPT_COUNT = 7;
export const STANDARD_READ_SECONDS = 3;
export const STANDARD_TIMER_SECONDS = 25;
export const DEPTH_PER_POINT = 10; // 100 pts = 1,000m; 700 pts = 7,000m

export const TIERS: Record<TierId, TierMeta> = {
  VANILLA: {
    id: 'VANILLA',
    label: 'VANILLA',
    shortLabel: 'VN',
    points: 10,
    depth: 100,
    segment: 1,
    color: '#6b8fae',
    glow: 'rgba(107, 143, 174, 0.35)',
    dimBg: 'rgba(107, 143, 174, 0.14)',
    defaultQuip: 'Safe enough for a greeting card.',
  },
  SUSPICIOUS: {
    id: 'SUSPICIOUS',
    label: 'SUSPICIOUS',
    shortLabel: 'SP',
    points: 15,
    depth: 150,
    segment: 2,
    color: '#3eb8b0',
    glow: 'rgba(62, 184, 176, 0.35)',
    dimBg: 'rgba(62, 184, 176, 0.14)',
    defaultQuip: 'The first edgy thought everyone else had.',
  },
  MORBID: {
    id: 'MORBID',
    label: 'MORBID',
    shortLabel: 'MB',
    points: 30,
    depth: 300,
    segment: 3,
    color: '#9db44b',
    glow: 'rgba(157, 180, 75, 0.35)',
    dimBg: 'rgba(157, 180, 75, 0.14)',
    defaultQuip: 'Grim enough to kill the dinner conversation.',
  },
  BLEAK: {
    id: 'BLEAK',
    label: 'BLEAK',
    shortLabel: 'BL',
    points: 60,
    depth: 600,
    segment: 4,
    color: '#f58826',
    glow: 'rgba(245, 136, 38, 0.4)',
    dimBg: 'rgba(245, 136, 38, 0.16)',
    defaultQuip: 'Cold, quiet, and painfully accurate.',
  },
  VICIOUS: {
    id: 'VICIOUS',
    label: 'VICIOUS',
    shortLabel: 'VC',
    points: 85,
    depth: 850,
    segment: 5,
    color: '#f03e5e',
    glow: 'rgba(240, 62, 94, 0.48)',
    dimBg: 'rgba(240, 62, 94, 0.18)',
    defaultQuip: 'Sinister, sharp, and uncomfortably on-target.',
  },
  ABYSSAL: {
    id: 'ABYSSAL',
    label: 'ABYSSAL',
    shortLabel: 'AB',
    points: 100,
    depth: 1000,
    segment: 6,
    color: '#ffbe42',
    glow: 'rgba(255, 190, 66, 0.55)',
    dimBg: 'rgba(255, 190, 66, 0.18)',
    defaultQuip: 'Pitch-black perfection. One in a Darkillion.',
  },
};

export const TIER_ORDER: TierId[] = [
  'VANILLA',
  'SUSPICIOUS',
  'MORBID',
  'BLEAK',
  'VICIOUS',
  'ABYSSAL',
];

export const TIER_EMOJI: Record<TierId, string> = {
  VANILLA: '⬜',
  SUSPICIOUS: '🟦',
  MORBID: '🟩',
  BLEAK: '🟧',
  VICIOUS: '🟥',
  ABYSSAL: '🟨',
};

export interface DepthLandmark {
  depth: number;
  label: string;
  sublabel?: string;
}

export const DEPTH_LANDMARKS: DepthLandmark[] = [
  { depth: 200, label: 'Sunlight dies here' },
  { depth: 332, label: 'Deepest human scuba dive' },
  { depth: 640, label: 'Emperor penguins vanish' },
  { depth: 1000, label: 'Midnight Zone · Zero light' },
  { depth: 1500, label: 'Silence outweighs sound' },
  { depth: 2250, label: 'Sperm whale hunting floor' },
  { depth: 3100, label: 'Glass sponge graveyards' },
  { depth: 3800, label: 'Wreck of the Titanic' },
  { depth: 4500, label: 'Abyssal plains · Bone pressure' },
  { depth: 5300, label: 'Black smoker vents' },
  { depth: 6000, label: 'Hadal Zone · After Hades' },
  { depth: 7000, label: 'Trench Floor · Perfect dive' },
];

export interface DiveRank {
  minDepth: number;
  title: string;
  note: string;
}

export const DIVE_RANKS: DiveRank[] = [
  { minDepth: 0, title: 'Daylight Tourist', note: 'You barely got your ankles wet.' },
  { minDepth: 1000, title: 'Shallows Dweller', note: 'Suspicious, but still playing it safe.' },
  { minDepth: 2200, title: 'Twilight Drifter', note: 'You know where the shadows gather.' },
  { minDepth: 3400, title: 'Midnight Cynic', note: 'Your search history needs a priest.' },
  { minDepth: 4600, title: 'Abyssal Stalker', note: 'Disturbingly fluent in the bleak.' },
  { minDepth: 5800, title: 'Hadal Sovereign', note: 'Even the anglerfish flinched.' },
  { minDepth: 6600, title: 'One in a Darkillion', note: 'Pure obsidian instinct. Unmatched.' },
];

export function getDiveRank(depth: number): DiveRank {
  let rank = DIVE_RANKS[0];
  for (const r of DIVE_RANKS) {
    if (depth >= r.minDepth) rank = r;
  }
  return rank;
}

export function tierFromScores(darkness: number, relevance: number): TierId {
  // Relevance acts as a damper so barely-relevant dark words cannot cheat into ABYSSAL
  const relFactor =
    relevance >= 80
      ? 1
      : relevance >= 65
        ? 0.88
        : relevance >= 50
          ? 0.72
          : 0.55;
  const effective = darkness * relFactor;
  if (effective >= 88 && relevance >= 75) return 'ABYSSAL';
  if (effective >= 72) return 'VICIOUS';
  if (effective >= 52) return 'BLEAK';
  if (effective >= 34) return 'MORBID';
  if (effective >= 19) return 'SUSPICIOUS';
  return 'VANILLA';
}

export const DIVER_SKINS: SkinDef[] = [
  {
    id: 'pale-krill',
    name: 'Pale Krill',
    cost: 0,
    description: 'Ghost-pink crawler of the storm surface.',
    primaryColor: '#e85d75',
    accentColor: '#ff9bb0',
    eyeColor: '#090d14',
  },
  {
    id: 'bone-krill',
    name: 'Bone Shrimp',
    cost: 2500,
    description: 'Bleached calcium chitin from the abyssal floor.',
    primaryColor: '#ded7cb',
    accentColor: '#f5f1ea',
    eyeColor: '#e8385a',
  },
  {
    id: 'ember-lantern',
    name: 'Ember Krill',
    cost: 6000,
    description: 'Carries a hydrothermal spark into pitch darkness.',
    primaryColor: '#f58826',
    accentColor: '#ffce6b',
    eyeColor: '#120804',
  },
  {
    id: 'tide-wraith',
    name: 'Trench Wraith',
    cost: 12000,
    description: 'Bioluminescent cyan hull seen once every century.',
    primaryColor: '#3eb8b0',
    accentColor: '#8ef0ea',
    eyeColor: '#071418',
  },
  {
    id: 'blood-leviathan',
    name: 'Crimson Maw',
    cost: 25000,
    description: 'Dyed deep scarlet in the Hadal trenches.',
    primaryColor: '#b51e3a',
    accentColor: '#ff5270',
    eyeColor: '#ffbe42',
  },
  {
    id: 'obsidian-crown',
    name: 'Gilded Abyss',
    cost: 50000,
    description: 'Obsidian shell crowned with molten gold.',
    primaryColor: '#232933',
    accentColor: '#ffbe42',
    eyeColor: '#ff4769',
  },
];

export const REACTION_EMOJIS = ['💀', '🕯️', '🩸', '🥶', '👀', '🪦', '🔥'];

export const CODENAME_ADJECTIVES = [
  'Hollow',
  'Pale',
  'Grim',
  'Ashen',
  'Silent',
  'Bleak',
  'Cold',
  'Sunken',
  'Obsidian',
  'Dread',
  'Feral',
  'Cursed',
  'Rusty',
  'Bitter',
  'Mourning',
  'Trench',
  'Nocturne',
  'Stark',
];

export const CODENAME_NOUNS = [
  'Krill',
  'Moth',
  'Eel',
  'Crow',
  'Angler',
  'Urchin',
  'Lantern',
  'Squid',
  'Wraith',
  'Leech',
  'Barnacle',
  'Widow',
  'Vulture',
  'Hound',
  'Reef',
  'Shrike',
  'Nautilus',
  'Raven',
];

export function generateCodename(): string {
  const adj = CODENAME_ADJECTIVES[Math.floor(Math.random() * CODENAME_ADJECTIVES.length)];
  const noun = CODENAME_NOUNS[Math.floor(Math.random() * CODENAME_NOUNS.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${adj}${noun}${num}`;
}
