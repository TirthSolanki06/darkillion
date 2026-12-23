import { NextRequest, NextResponse } from 'next/server';
import {
  normalizePromptCount,
  normalizeTimerSeconds,
  toPublicRoomView,
} from '@/lib/room-engine';
import { generateUniqueRoomCode, listPublicRooms, saveRoom } from '@/lib/store';
import type { RoomRecord } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rooms = await listPublicRooms();
    return NextResponse.json({ rooms });
  } catch {
    return NextResponse.json({ rooms: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      playerId?: unknown;
      codename?: unknown;
      skinId?: unknown;
      roomName?: unknown;
      isPublic?: unknown;
      promptCount?: unknown;
      timerSeconds?: unknown;
      excludePromptIds?: unknown;
    };

    const playerId = typeof body.playerId === 'string' ? body.playerId.trim() : '';
    const codename =
      typeof body.codename === 'string' && body.codename.trim()
        ? body.codename.trim().slice(0, 22)
        : 'HollowDiver';
    const skinId = typeof body.skinId === 'string' ? body.skinId : 'pale-krill';

    if (!playerId) {
      return NextResponse.json({ error: 'Missing playerId.' }, { status: 400 });
    }

    const code = await generateUniqueRoomCode();
    const now = Date.now();
    const excludePromptIds = Array.isArray(body.excludePromptIds)
      ? body.excludePromptIds.filter((x): x is string => typeof x === 'string')
      : [];

    const room: RoomRecord = {
      code,
      createdAt: now,
      updatedAt: now,
      hostId: playerId,
      status: 'waiting',
      settings: {
        name:
          typeof body.roomName === 'string' && body.roomName.trim()
            ? body.roomName.trim().slice(0, 28)
            : `${codename}’s Dive`,
        isPublic: Boolean(body.isPublic),
        promptCount: normalizePromptCount(body.promptCount),
        timerSeconds: normalizeTimerSeconds(body.timerSeconds),
      },
      players: {
        [playerId]: {
          id: playerId,
          codename,
          skinId,
          isHost: true,
          totalPoints: 0,
          totalDepth: 0,
          totalAcceptedTimeMs: 0,
          abyssalCount: 0,
          joinedAt: now,
          lastSeenAt: now,
          lockedIn: false,
        },
      },
      prompts: [],
      usedPromptIds: excludePromptIds.slice(-180),
      currentRoundIndex: 0,
      rounds: [],
      reactions: [],
      diveNumber: 0,
    };

    await saveRoom(room);
    return NextResponse.json({ room: toPublicRoomView(room, playerId) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to create room.' }, { status: 500 });
  }
}
