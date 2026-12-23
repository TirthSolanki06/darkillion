import { NextRequest, NextResponse } from 'next/server';
import { scoreSubmission } from '@/lib/scoring';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      promptId?: unknown;
      answer?: unknown;
    };

    const promptId = typeof body.promptId === 'string' ? body.promptId.trim() : '';
    const answer = typeof body.answer === 'string' ? body.answer : '';

    if (!promptId) {
      return NextResponse.json({ error: 'Missing promptId.' }, { status: 400 });
    }

    const result = await scoreSubmission(promptId, answer);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Scoring engine error.' }, { status: 500 });
  }
}
