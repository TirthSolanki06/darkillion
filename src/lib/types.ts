export type TierId =
  | 'VANILLA'
  | 'SUSPICIOUS'
  | 'MORBID'
  | 'BLEAK'
  | 'VICIOUS'
  | 'ABYSSAL';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';

export type Category =
  | 'Everyday Life'
  | 'Relationships'
  | 'Family & Childhood'
  | 'Work & Corporate'
  | 'Food & Drink'
  | 'Health & Medicine'
  | 'Places & Travel'
  | 'Objects & Things'
  | 'History & Society'
  | 'Nature & Animals'
  | 'Science & Body'
  | 'Pop Culture'
  | 'Crime & Ethics'
  | 'Mind & Emotions'
  | 'Secrets & Lies'
  | 'Traditions & Holidays'
  | 'Money & Ambition'
  | 'Language & Words'
  | 'School & Youth'
  | 'Tech & Internet';

export interface CuratedAnswer {
  /** Primary canonical English answer (lowercase trimmed) */
  text: string;
  /** Optional alternate spellings, plurals, synonyms, or common phrases */
  aliases?: string[];
  /** Darkness tier (10 to 100 pts) */
  tier: TierId;
  /** 0-100 darkness rating */
  darkness: number;
  /** 0-100 relevance rating */
  relevance: number;
  /** Punchy 1-line dark commentary */
  quip?: string;
}

export interface PromptDef {
  id: string;
  text: string;
  category: Category;
  difficulty: Difficulty;
  /**
   * Thematic keywords for semantic relevance checking of unbanked answers.
   * Helps the hybrid engine distinguish relevant valid English answers from random edgy words.
   */
  relevanceTags: string[];
  /**
   * Rough expected answer type hint (used by AI judge & heuristic engine).
   */
  hintType?: string;
  /**
   * Whether the prompt specifically prefers darker concrete things, concepts, actions, places, etc.
   */
  answers: CuratedAnswer[];
}

/** Public prompt sent to clients (no spoiler answer bank during active round!) */
export interface PublicPrompt {
  id: string;
  text: string;
  category: Category;
  difficulty: Difficulty;
}

/** Full prompt info returned only AFTER round/dive ends (for The Autopsy review) */
export interface PromptAutopsy {
  id: string;
  text: string;
  category: Category;
  difficulty: Difficulty;
  examples: {
    tier: TierId;
    text: string;
    darkness: number;
    relevance: number;
    quip?: string;
  }[];
}

export type SourceLanguage = 'en' | 'hi' | 'gu' | 'hi-latn' | 'gu-latn' | 'unknown';

export interface ScoreResult {
  accepted: boolean;
  /** Refusal message when accepted === false */
  reason?: string;
  /** Original input typed by player */
  rawInput: string;
  /** Normalized/display English answer (or translated English answer) */
  displayAnswer: string;
  /** Detected source language */
  detectedLanguage: SourceLanguage;
  /** True when the input was translated from Hindi/Gujarati/Hinglish/Gujlish */
  wasTranslated: boolean;
  /** Short label e.g. "Gujarati" or "Hindi" */
  languageLabel?: string;
  /** Assigned darkness tier (undefined if refused) */
  tier?: TierId;
  /** Points awarded (0 if refused, 10-100 if accepted) */
  points: number;
  /** Depth sunk in metres (points * 10) */
  depth: number;
  /** 0-100 darkness score */
  darkness: number;
  /** 0-100 relevance score */
  relevance: number;
  /** Punchy 1-line commentary */
  flavor: string;
  /** Scoring engine that produced this verdict */
  source: 'bank' | 'cache' | 'ai' | 'heuristic' | 'refusal';
}

export interface DiveRecordEntry {
  prompt: PublicPrompt;
  result: ScoreResult | null; // null if timed out / passed
  passed: boolean;
  elapsedMs: number;
}

export interface TierMeta {
  id: TierId;
  label: string;
  shortLabel: string;
  points: number;
  depth: number;
  segment: number; // 1..6
  color: string;
  glow: string;
  dimBg: string;
  defaultQuip: string;
}

export interface SkinDef {
  id: string;
  name: string;
  cost: number;
  description: string;
  primaryColor: string;
  accentColor: string;
  eyeColor: string;
}

export interface PlayerProfile {
  id: string;
  codename: string;
  skinId: string;
  unlockedSkins: string[];
  tokens: number;
  bestDepth: number;
  totalDives: number;
  totalPromptsAnswered: number;
  abyssalHits: number;
  translationsUsed: number;
  seenPromptIds: string[];
  soundEnabled: boolean;
}

/* ---- Multiplayer Types ---- */

export type RoomStatus = 'waiting' | 'reading' | 'active' | 'reveal' | 'finished';

export interface RoomSettings {
  promptCount: number; // default 7 (Standard Dive)
  timerSeconds: number; // default 25
  isPublic: boolean;
  name: string;
}

export interface RoomReaction {
  id: string;
  playerId: string;
  codename: string;
  emoji: string;
  createdAt: number;
}

export interface RoomSubmission {
  playerId: string;
  accepted: boolean;
  passed: boolean;
  result: ScoreResult | null;
  elapsedMs: number;
  submittedAt: number;
}

export interface RoomPlayer {
  id: string;
  codename: string;
  skinId: string;
  isHost: boolean;
  totalPoints: number;
  totalDepth: number;
  totalAcceptedTimeMs: number;
  abyssalCount: number;
  joinedAt: number;
  lastSeenAt: number;
  /** Latest round lock state (spoiler-free during active round) */
  lockedIn: boolean;
}

export interface RoomRound {
  index: number;
  prompt: PublicPrompt;
  startedAt: number; // server epoch ms when reading begins
  activeAt: number;  // server epoch ms when 25s timer begins (+3000ms)
  endsAt: number;    // server epoch ms when timer hits 0
  submissions: Record<string, RoomSubmission>;
}

export interface RoomRecord {
  code: string;
  createdAt: number;
  updatedAt: number;
  hostId: string;
  status: RoomStatus;
  settings: RoomSettings;
  players: Record<string, RoomPlayer>;
  prompts: PromptDef[]; // full prompt definitions stored server-side only
  usedPromptIds: string[];
  currentRoundIndex: number;
  rounds: RoomRound[];
  reactions: RoomReaction[];
  diveNumber: number;
}

/** Client-safe view of a multiplayer room (never leaks answer banks or active unrevealed answers) */
export interface PublicRoomView {
  code: string;
  status: RoomStatus;
  hostId: string;
  settings: RoomSettings;
  serverNow: number;
  diveNumber: number;
  totalRounds: number;
  currentRoundIndex: number;
  players: RoomPlayer[];
  currentRound: {
    index: number;
    prompt: PublicPrompt;
    startedAt: number;
    activeAt: number;
    endsAt: number;
    lockedCount: number;
    mySubmission: RoomSubmission | null;
    /** Populated only in 'reveal' or 'finished' */
    revealSubmissions: Record<string, RoomSubmission> | null;
    /** Populated only in 'reveal' or 'finished' */
    autopsy: PromptAutopsy | null;
  } | null;
  /** Full history of rounds revealed so far (for final screen) */
  completedAutopsies: PromptAutopsy[];
  reactions: RoomReaction[];
}
