import type { DataSource } from 'typeorm';
import { castVote } from './vote-service.js';
import { TypeOrmVoteStore } from './vote-store.js';
import type { VoteDirection } from './vote-rules.js';
import { recalculateCommunityRankings } from './recalculate-community-rankings.js';

export async function executeVote(
  db: DataSource,
  userId: number,
  modelId: number,
  direction: VoteDirection,
): Promise<VoteDirection | null> {
  return db.transaction(async (manager) => {
    const store = new TypeOrmVoteStore(manager);

    return castVote(
      store,
      async () => recalculateCommunityRankings(manager),
      userId,
      modelId,
      direction,
    );
  });
}
