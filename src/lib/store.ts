import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { RoomRecord, ScoreResult } from './types';

const ROOM_TTL_SECONDS = 60 * 60 * 4; // 4 hours
const VERDICT_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const PUBLIC_INDEX_KEY = 'darkillion:public_rooms';
const LOCAL_STORE_PATH = join(tmpdir(), 'darkillion-store-v1.json');

interface LocalStoreData {
  rooms: Record<string, { data: RoomRecord; expiresAt: number }>;
  verdicts: Record<string, { data: ScoreResult; expiresAt: number }>;
}

const g = globalThis as typeof globalThis & {
  __darkillionLocalStore?: LocalStoreData;
};

export type RedisConfigSource = 'upstash' | 'kv' | 'prefixed' | 'tcp-only' | 'none';

function getRedisConfig(): {
  url: string;
  token: string;
  source: Exclude<RedisConfigSource, 'tcp-only' | 'none'>;
} | null {
  const directUpstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const directUpstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (directUpstashUrl && directUpstashToken) {
    return {
      url: directUpstashUrl.replace(/\/$/, ''),
      token: directUpstashToken,
      source: 'upstash',
    };
  }

  const directKvUrl = process.env.KV_REST_API_URL?.trim();
  const directKvToken = process.env.KV_REST_API_TOKEN?.trim();
  if (directKvUrl && directKvToken) {
    return {
      url: directKvUrl.replace(/\/$/, ''),
      token: directKvToken,
      source: 'kv',
    };
  }

  // Handle Vercel Marketplace custom prefixes (e.g. DARKILLION_KV_REST_API_URL)
  const envEntries = Object.entries(process.env);
  for (const [key, val] of envEntries) {
    if (!val) continue;
    if (key.endsWith('_UPSTASH_REDIS_REST_URL')) {
      const prefix = key.slice(0, -'_UPSTASH_REDIS_REST_URL'.length);
      const token = process.env[`${prefix}_UPSTASH_REDIS_REST_TOKEN`]?.trim();
      if (token) {
        return { url: val.trim().replace(/\/$/, ''), token, source: 'prefixed' };
      }
    }
    if (key.endsWith('_KV_REST_API_URL')) {
      const prefix = key.slice(0, -'_KV_REST_API_URL'.length);
      const token = process.env[`${prefix}_KV_REST_API_TOKEN`]?.trim();
      if (token) {
        return { url: val.trim().replace(/\/$/, ''), token, source: 'prefixed' };
      }
    }
  }

  return null;
}

export function getRedisSource(): RedisConfigSource {
  const cfg = getRedisConfig();
  if (cfg) return cfg.source;
  const hasTcpOnly = Object.keys(process.env).some(
    (k) =>
      (k === 'REDIS_URL' ||
        k === 'KV_URL' ||
        k.endsWith('_REDIS_URL') ||
        k.endsWith('_KV_URL')) &&
      Boolean(process.env[k]?.trim())
  );
  return hasTcpOnly ? 'tcp-only' : 'none';
}

export function isRedisConfigured(): boolean {
  return getRedisConfig() !== null;
}

async function redisCmd<T = unknown>(...args: (string | number)[]): Promise<T | null> {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: T; error?: string };
    if (json.error) return null;
    return json.result ?? null;
  } catch {
    return null;
  }
}

function getLocalStore(): LocalStoreData {
  if (!g.__darkillionLocalStore) {
    if (existsSync(LOCAL_STORE_PATH)) {
      try {
        const parsed = JSON.parse(readFileSync(LOCAL_STORE_PATH, 'utf8')) as LocalStoreData;
        if (parsed && parsed.rooms && parsed.verdicts) {
          g.__darkillionLocalStore = parsed;
        }
      } catch {
        // ignore corrupted temp file
      }
    }
    if (!g.__darkillionLocalStore) {
      g.__darkillionLocalStore = { rooms: {}, verdicts: {} };
    }
  }
  return g.__darkillionLocalStore;
}

function persistLocalStore(): void {
  try {
    const dir = tmpdir();
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(LOCAL_STORE_PATH, JSON.stringify(getLocalStore()), 'utf8');
  } catch {
    // Non-fatal in read-only environments
  }
}

function cleanupExpired(store: LocalStoreData): void {
  const now = Date.now();
  for (const [k, v] of Object.entries(store.rooms)) {
    if (v.expiresAt < now) delete store.rooms[k];
  }
  for (const [k, v] of Object.entries(store.verdicts)) {
    if (v.expiresAt < now) delete store.verdicts[k];
  }
}

/* ---- Verdict Cache ---- */

export async function getCachedVerdict(
  promptId: string,
  normalizedKey: string
): Promise<ScoreResult | null> {
  const key = `darkillion:verdict:${promptId}:${normalizedKey}`;
  if (isRedisConfigured()) {
    const raw = await redisCmd<string>('GET', key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as ScoreResult;
    } catch {
      return null;
    }
  }
  const store = getLocalStore();
  cleanupExpired(store);
  return store.verdicts[key]?.data ?? null;
}

export async function setCachedVerdict(
  promptId: string,
  normalizedKey: string,
  result: ScoreResult
): Promise<void> {
  const key = `darkillion:verdict:${promptId}:${normalizedKey}`;
  if (isRedisConfigured()) {
    await redisCmd('SET', key, JSON.stringify(result), 'EX', VERDICT_TTL_SECONDS);
    return;
  }
  const store = getLocalStore();
  store.verdicts[key] = {
    data: result,
    expiresAt: Date.now() + VERDICT_TTL_SECONDS * 1000,
  };
  persistLocalStore();
}

/* ---- Multiplayer Room Store ---- */

export async function getRoom(code: string): Promise<RoomRecord | null> {
  const cleanCode = code.trim();
  const key = `darkillion:room:${cleanCode}`;
  if (isRedisConfigured()) {
    const raw = await redisCmd<string>('GET', key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as RoomRecord;
    } catch {
      return null;
    }
  }
  const store = getLocalStore();
  cleanupExpired(store);
  return store.rooms[cleanCode]?.data ?? null;
}

export async function saveRoom(room: RoomRecord): Promise<void> {
  room.updatedAt = Date.now();
  const key = `darkillion:room:${room.code}`;
  if (isRedisConfigured()) {
    await redisCmd('SET', key, JSON.stringify(room), 'EX', ROOM_TTL_SECONDS);
    if (room.settings.isPublic && room.status !== 'finished') {
      await redisCmd('SADD', PUBLIC_INDEX_KEY, room.code);
      await redisCmd('EXPIRE', PUBLIC_INDEX_KEY, ROOM_TTL_SECONDS);
    } else {
      await redisCmd('SREM', PUBLIC_INDEX_KEY, room.code);
    }
    return;
  }
  const store = getLocalStore();
  cleanupExpired(store);
  store.rooms[room.code] = {
    data: room,
    expiresAt: Date.now() + ROOM_TTL_SECONDS * 1000,
  };
  persistLocalStore();
}

export async function deleteRoom(code: string): Promise<void> {
  const cleanCode = code.trim();
  if (isRedisConfigured()) {
    await redisCmd('DEL', `darkillion:room:${cleanCode}`);
    await redisCmd('SREM', PUBLIC_INDEX_KEY, cleanCode);
    return;
  }
  const store = getLocalStore();
  delete store.rooms[cleanCode];
  persistLocalStore();
}

export interface PublicRoomSummary {
  code: string;
  name: string;
  playerCount: number;
  promptCount: number;
  timerSeconds: number;
  status: RoomRecord['status'];
  diveNumber: number;
}

export async function listPublicRooms(): Promise<PublicRoomSummary[]> {
  let rooms: RoomRecord[] = [];
  if (isRedisConfigured()) {
    const codes = await redisCmd<string[]>('SMEMBERS', PUBLIC_INDEX_KEY);
    if (Array.isArray(codes) && codes.length > 0) {
      const fetched = await Promise.all(codes.slice(0, 30).map((c) => getRoom(c)));
      for (let i = 0; i < fetched.length; i++) {
        const r = fetched[i];
        if (!r || !r.settings.isPublic) {
          await redisCmd('SREM', PUBLIC_INDEX_KEY, codes[i]);
        } else {
          rooms.push(r);
        }
      }
    }
  } else {
    const store = getLocalStore();
    cleanupExpired(store);
    rooms = Object.values(store.rooms)
      .map((entry) => entry.data)
      .filter((r) => r.settings.isPublic);
  }

  return rooms
    .filter((r) => Object.keys(r.players).length > 0)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 20)
    .map((r) => ({
      code: r.code,
      name: r.settings.name,
      playerCount: Object.keys(r.players).length,
      promptCount: r.settings.promptCount,
      timerSeconds: r.settings.timerSeconds,
      status: r.status,
      diveNumber: r.diveNumber,
    }));
}

export async function generateUniqueRoomCode(): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const existing = await getRoom(code);
    if (!existing) return code;
  }
  return String(Date.now()).slice(-6);
}
