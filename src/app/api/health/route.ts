import { NextResponse } from 'next/server';
import { getAllCategories, TOTAL_PROMPT_COUNT } from '@/lib/prompts';
import { getScoringMode } from '@/lib/scoring';
import { getRedisSource, isRedisConfigured } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    ok: true,
    totalPrompts: TOTAL_PROMPT_COUNT,
    categoryCount: getAllCategories().length,
    categories: getAllCategories(),
    scoringMode: getScoringMode(),
    roomStore: isRedisConfigured() ? 'redis' : 'local',
    redisSource: getRedisSource(),
    languages: ['English', 'Hindi', 'Gujarati', 'Hinglish', 'Gujlish'],
  });
}
