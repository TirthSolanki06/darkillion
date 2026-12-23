import { NextRequest, NextResponse } from 'next/server';
import { moveToNextRound, toPublicRoomView } from '@/lib/room-engine';
import { getRoom, saveRoom } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const room = await getRoom(code);
  if (!room) {
    return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
  }

  const body = (await req.json().catch(() => ({}))) as { playerId?: unknown };
  const playerId = typeof body.playerId === 'string' ? body.playerId.trim() : '';

  if (playerId !== room.hostId) {
    return NextResponse.json(
      { error: 'Waiting for the host to continue.' },
      { status: 403 }
    );
  }

  if (room.status === 'reveal') {
    moveToNextRound(room);
    await saveRoom(room);
  }

  return NextResponse.json({ room: toPublicRoomView(room, playerId) });
}
