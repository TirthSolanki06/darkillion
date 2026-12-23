import { selectDivePrompts, toPromptAutopsy, toPublicPrompt } from './prompts';
import { STANDARD_READ_SECONDS, STANDARD_TIMER_SECONDS } from './tiers';
import type { PublicRoomView, RoomPlayer, RoomRecord, RoomRound } from './types';

export const MAX_ROOM_PLAYERS = 40;
const STALE_REACTION_MS = 12_000;

export function createRound(room: RoomRecord, index: number, now = Date.now()): RoomRound {
  const prompt = room.prompts[index];
  const activeAt = now + STANDARD_READ_SECONDS * 1000;
  const endsAt = activeAt + room.settings.timerSeconds * 1000;
  return {
    index,
    prompt: toPublicPrompt(prompt),
    startedAt: now,
    activeAt,
    endsAt,
    submissions: {},
  };
}

/**
 * Transitions room status deterministically based on server clock and submissions.
 * Returns true if the room mutated and should be persisted.
 */
export function advanceRoomClock(room: RoomRecord, now = Date.now()): boolean {
  let dirty = false;

  // Prune old reactions
  const freshReactions = room.reactions.filter((r) => now - r.createdAt < STALE_REACTION_MS);
  if (freshReactions.length !== room.reactions.length) {
    room.reactions = freshReactions;
    dirty = true;
  }

  const currentRound = room.rounds[room.currentRoundIndex];
  if (!currentRound) return dirty;

  const playerIds = Object.keys(room.players);
  const allLocked =
    playerIds.length > 0 &&
    playerIds.every((id) => Boolean(currentRound.submissions[id]));

  if (room.status === 'reading' && now >= currentRound.activeAt) {
    room.status = 'active';
    dirty = true;
  }

  if (room.status === 'active' || (room.status === 'reading' && allLocked)) {
    const timedOut = now >= currentRound.endsAt + 1200; // small 1.2s grace for auto-submit

    if (allLocked || timedOut) {
      // Mark non-submitters as timed-out passes so reveal shows everyone cleanly
      for (const id of playerIds) {
        if (!currentRound.submissions[id]) {
          currentRound.submissions[id] = {
            playerId: id,
            accepted: false,
            passed: true,
            result: null,
            elapsedMs: room.settings.timerSeconds * 1000,
            submittedAt: now,
          };
          room.players[id].lockedIn = true;
        }
      }
      room.status = 'reveal';
      dirty = true;
    }
  }

  return dirty;
}

export function recalcRoomPlayerTotals(room: RoomRecord): void {
  for (const player of Object.values(room.players)) {
    let totalPoints = 0;
    let totalDepth = 0;
    let totalAcceptedTimeMs = 0;
    let abyssalCount = 0;

    for (const round of room.rounds) {
      const sub = round.submissions[player.id];
      if (sub && sub.accepted && sub.result) {
        totalPoints += sub.result.points;
        totalDepth += sub.result.depth;
        totalAcceptedTimeMs += sub.elapsedMs;
        if (sub.result.tier === 'ABYSSAL') abyssalCount++;
      }
    }

    player.totalPoints = totalPoints;
    player.totalDepth = totalDepth;
    player.totalAcceptedTimeMs = totalAcceptedTimeMs;
    player.abyssalCount = abyssalCount;
  }
}

export function startNewDive(room: RoomRecord, extraExcludeIds: string[] = []): void {
  const combinedExclude = Array.from(new Set([...room.usedPromptIds, ...extraExcludeIds]));
  const { prompts, recycled } = selectDivePrompts(room.settings.promptCount, combinedExclude);

  if (recycled) {
    room.usedPromptIds = prompts.map((p) => p.id);
  } else {
    room.usedPromptIds = Array.from(new Set([...room.usedPromptIds, ...prompts.map((p) => p.id)]));
  }

  room.prompts = prompts;
  room.diveNumber += 1;
  room.currentRoundIndex = 0;
  room.rounds = [createRound(room, 0, Date.now())];
  room.status = 'reading';

  for (const p of Object.values(room.players)) {
    p.totalPoints = 0;
    p.totalDepth = 0;
    p.totalAcceptedTimeMs = 0;
    p.abyssalCount = 0;
    p.lockedIn = false;
  }
}

export function moveToNextRound(room: RoomRecord): void {
  const nextIndex = room.currentRoundIndex + 1;
  if (nextIndex >= room.prompts.length) {
    room.status = 'finished';
    recalcRoomPlayerTotals(room);
    return;
  }
  room.currentRoundIndex = nextIndex;
  room.rounds[nextIndex] = createRound(room, nextIndex, Date.now());
  room.status = 'reading';
  for (const p of Object.values(room.players)) {
    p.lockedIn = false;
  }
}

export function sortPlayers(players: Record<string, RoomPlayer>): RoomPlayer[] {
  return Object.values(players).sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    // Tie-breaker: faster cumulative accepted answer time (exact Krillion rule)
    if (a.totalAcceptedTimeMs !== b.totalAcceptedTimeMs) {
      return a.totalAcceptedTimeMs - b.totalAcceptedTimeMs;
    }
    return a.joinedAt - b.joinedAt;
  });
}

export function toPublicRoomView(room: RoomRecord, viewerId?: string): PublicRoomView {
  const now = Date.now();
  const round = room.rounds[room.currentRoundIndex] ?? null;
  const players = sortPlayers(room.players);
  const canReveal = room.status === 'reveal' || room.status === 'finished';

  const completedAutopsies = room.rounds
    .filter((_, idx) => idx < room.currentRoundIndex || canReveal)
    .map((r) => {
      const def = room.prompts[r.index];
      return def ? toPromptAutopsy(def) : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return {
    code: room.code,
    status: room.status,
    hostId: room.hostId,
    settings: room.settings,
    serverNow: now,
    diveNumber: room.diveNumber,
    totalRounds: room.prompts.length || room.settings.promptCount,
    currentRoundIndex: room.currentRoundIndex,
    players,
    currentRound: round
      ? {
          index: round.index,
          prompt: round.prompt,
          startedAt: round.startedAt,
          activeAt: round.activeAt,
          endsAt: round.endsAt,
          lockedCount: Object.keys(round.submissions).length,
          mySubmission: viewerId ? (round.submissions[viewerId] ?? null) : null,
          revealSubmissions: canReveal ? round.submissions : null,
          autopsy:
            canReveal && room.prompts[round.index]
              ? toPromptAutopsy(room.prompts[round.index])
              : null,
        }
      : null,
    completedAutopsies,
    reactions: room.reactions,
  };
}

export function normalizeTimerSeconds(val: unknown): number {
  const num = Number(val);
  const allowed = [15, 20, 25, 30, 45, 60];
  if (allowed.includes(num)) return num;
  return STANDARD_TIMER_SECONDS;
}

export function normalizePromptCount(val: unknown): number {
  const num = Number(val);
  if (Number.isFinite(num) && num >= 5 && num <= 21) return Math.round(num);
  return 7;
}
