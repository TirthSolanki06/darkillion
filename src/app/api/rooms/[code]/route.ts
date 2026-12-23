import { NextRequest, NextResponse } from 'next/server';
import { advanceRoomClock, toPublicRoomView } from '@/lib/room-engine';
import { getRoom, saveRoom } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const room = await getRoom(code);
  if (!room) {
    return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
  }

  const viewerId = req.nextUrl.searchParams.get('playerId') || undefined;
  let dirty = advanceRoomClock(room, Date.now());
  if (viewerId && room.players[viewerId]) {
    room.players[viewerId].lastSeenAt = Date.now();
    dirty = true;
  }
  if (dirty) {
    await saveRoom(room);
  }

  return NextResponse.json({ room: toPublicRoomView(room, viewerId) });
}
