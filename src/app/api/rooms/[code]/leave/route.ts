import { NextRequest, NextResponse } from 'next/server';
import { deleteRoom, getRoom, saveRoom } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const room = await getRoom(code);
  if (!room) {
    return NextResponse.json({ ok: true });
  }

  const body = (await req.json().catch(() => ({}))) as { playerId?: unknown };
  const playerId = typeof body.playerId === 'string' ? body.playerId.trim() : '';

  if (playerId && room.players[playerId]) {
    delete room.players[playerId];
    const remaining = Object.values(room.players).sort((a, b) => a.joinedAt - b.joinedAt);
    if (remaining.length === 0) {
      await deleteRoom(code);
      return NextResponse.json({ ok: true, deleted: true });
    }
    if (room.hostId === playerId) {
      room.hostId = remaining[0].id;
      remaining[0].isHost = true;
    }
    await saveRoom(room);
  }

  return NextResponse.json({ ok: true });
}
