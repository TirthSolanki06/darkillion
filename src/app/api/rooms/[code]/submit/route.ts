import { NextRequest, NextResponse } from 'next/server';
import {
  advanceRoomClock,
  recalcRoomPlayerTotals,
  toPublicRoomView,
} from '@/lib/room-engine';
import { scoreSubmission } from '@/lib/scoring';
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

  const body = (await req.json().catch(() => ({}))) as {
    playerId?: unknown;
    answer?: unknown;
    pass?: unknown;
    isTimeoutAuto?: unknown;
  };
  const playerId = typeof body.playerId === 'string' ? body.playerId.trim() : '';
  const player = room.players[playerId];
  if (!player) {
    return NextResponse.json({ error: 'Join the room first.' }, { status: 403 });
  }

  const now = Date.now();
  advanceRoomClock(room, now);

  const round = room.rounds[room.currentRoundIndex];
  if (!round) {
    return NextResponse.json({ error: 'No active round.' }, { status: 409 });
  }

  if (round.submissions[playerId]) {
    return NextResponse.json({
      result: round.submissions[playerId].result,
      room: toPublicRoomView(room, playerId),
      alreadySubmitted: true,
    });
  }

  const pass = Boolean(body.pass);
  const answer = typeof body.answer === 'string' ? body.answer : '';
  const isTimeoutAuto = Boolean(body.isTimeoutAuto);
  const elapsedMs = Math.max(
    0,
    Math.min(room.settings.timerSeconds * 1000, now - round.activeAt)
  );

  // Only accept passes during active or within grace window of timeout
  if (pass) {
    round.submissions[playerId] = {
      playerId,
      accepted: false,
      passed: true,
      result: null,
      elapsedMs,
      submittedAt: now,
    };
    player.lockedIn = true;
    recalcRoomPlayerTotals(room);
    advanceRoomClock(room, now);
    await saveRoom(room);
    return NextResponse.json({
      result: null,
      passed: true,
      room: toPublicRoomView(room, playerId),
    });
  }

  // Score the submitted answer
  const result = await scoreSubmission(round.prompt.id, answer);

  if (result.accepted) {
    round.submissions[playerId] = {
      playerId,
      accepted: true,
      passed: false,
      result,
      elapsedMs,
      submittedAt: now,
    };
    player.lockedIn = true;
    recalcRoomPlayerTotals(room);
    advanceRoomClock(room, now);
    await saveRoom(room);
    return NextResponse.json({
      result,
      room: toPublicRoomView(room, playerId),
    });
  }

  // If timer expired on an auto-submitted invalid answer, lock them in as refused miss
  if (isTimeoutAuto || now >= round.endsAt) {
    round.submissions[playerId] = {
      playerId,
      accepted: false,
      passed: false,
      result,
      elapsedMs: room.settings.timerSeconds * 1000,
      submittedAt: now,
    };
    player.lockedIn = true;
    recalcRoomPlayerTotals(room);
    advanceRoomClock(room, now);
    await saveRoom(room);
  }

  return NextResponse.json({
    result,
    room: toPublicRoomView(room, playerId),
  });
}
