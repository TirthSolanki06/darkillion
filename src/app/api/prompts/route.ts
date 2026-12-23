import { NextRequest, NextResponse } from 'next/server';
import {
  getAllCategories,
  selectDivePrompts,
  toPromptAutopsy,
  toPublicPrompt,
  TOTAL_PROMPT_COUNT,
} from '@/lib/prompts';
import { STANDARD_PROMPT_COUNT } from '@/lib/tiers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      excludeIds?: unknown;
      count?: unknown;
      autopsyIds?: unknown;
    };

    // Optional lookup mode for post-dive Autopsy review of solo prompts
    if (Array.isArray(body.autopsyIds) && body.autopsyIds.length > 0) {
      const { getPromptById } = await import('@/lib/prompts');
      const autopsies = body.autopsyIds
        .filter((id): id is string => typeof id === 'string')
        .slice(0, 25)
        .map((id) => getPromptById(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map((p) => toPromptAutopsy(p));
      return NextResponse.json({ autopsies });
    }

    const excludeIds = Array.isArray(body.excludeIds)
      ? body.excludeIds.filter((id): id is string => typeof id === 'string')
      : [];
    const count =
      typeof body.count === 'number' && body.count >= 1 && body.count <= 21
        ? Math.round(body.count)
        : STANDARD_PROMPT_COUNT;

    const { prompts, recycled } = selectDivePrompts(count, excludeIds);

    return NextResponse.json({
      prompts: prompts.map(toPublicPrompt),
      recycled,
      totalPrompts: TOTAL_PROMPT_COUNT,
      categoryCount: getAllCategories().length,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to deal prompts.' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    totalPrompts: TOTAL_PROMPT_COUNT,
    categoryCount: getAllCategories().length,
    categories: getAllCategories(),
  });
}
