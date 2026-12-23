import { NextRequest, NextResponse } from 'next/server';
import {
  advanceRoomClock,
  MAX_ROOM_PLAYERS,
  toPublicRoomView,
} from '@/lib/room-engine';
import { getRoom, saveRoom } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const room = await getRoom(code);
  if (!room) {
    return NextResponse.json(
      { error: 'No dive room matches that 6-digit code.' },
      { status: 404 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    playerId?: unknown;
    codename?: unknown;
    skinId?: unknown;
  };
  const playerId = typeof body.playerId === 'string' ? body.playerId.trim() : '';
  const codename =
    typeof body.codename === 'string' && body.codename.trim()
      ? body.codename.trim().slice(0, 22)
      : 'PaleDiver';
  const skinId = typeof body.skinId === 'string' ? body.skinId : 'pale-krill';

  if (!playerId) {
    return NextResponse.json({ error: 'Missing playerId.' }, { status: 400 });
  }

  const now = Date.now();
  advanceRoomClock(room, now);

  if (!room.players[playerId]) {
    if (Object.keys(room.players).length >= MAX_ROOM_PLAYERS) {
      return NextResponse.json({ error: 'Room is full (40 divers max).' }, { status: 409 });
    }
    room.players[playerId] = {
      id: playerId,
      codename,
      skinId,
      isHost: room.hostId === playerId,
      totalPoints: 0,
      totalDepth: 0,
      totalAcceptedTimeMs: 0,
      abyssalCount: 0,
      joinedAt: now,
      lastSeenAt: now,
      lockedIn: false,
    };
  } else {
    room.players[playerId].codename = codename;
    room.players[playerId].skinId = skinId;
    room.players[playerId].lastSeenAt = now;
  }

  await saveRoom(room);
  return NextResponse.json({ room: toPublicRoomView(room, playerId) });
}
