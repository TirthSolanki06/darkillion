import { GameClient } from '@/components/GameClient';
import { getAllCategories, TOTAL_PROMPT_COUNT } from '@/lib/prompts';
import { getScoringMode } from '@/lib/scoring';
import { isRedisConfigured } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  return (
    <GameClient
      totalPrompts={TOTAL_PROMPT_COUNT}
      categoryCount={getAllCategories().length}
      scoringMode={getScoringMode()}
      roomStore={isRedisConfigured() ? 'redis' : 'local'}
    />
  );
}
