import { NextRequest, NextResponse } from 'next/server';
import { toPublicRoomView } from '@/lib/room-engine';
import { getRoom, saveRoom } from '@/lib/store';
import { REACTION_EMOJIS } from '@/lib/tiers';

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

  const body = (await req.json().catch(() => ({}))) as {
    playerId?: unknown;
    emoji?: unknown;
  };
  const playerId = typeof body.playerId === 'string' ? body.playerId.trim() : '';
  const emoji = typeof body.emoji === 'string' ? body.emoji : '';
  const player = room.players[playerId];
  if (!player || !REACTION_EMOJIS.includes(emoji)) {
    return NextResponse.json({ error: 'Invalid reaction.' }, { status: 400 });
  }

  room.reactions.push({
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    playerId,
    codename: player.codename,
    emoji,
    createdAt: Date.now(),
  });
  if (room.reactions.length > 20) {
    room.reactions = room.reactions.slice(-20);
  }

  await saveRoom(room);
  return NextResponse.json({ room: toPublicRoomView(room, playerId) });
}
