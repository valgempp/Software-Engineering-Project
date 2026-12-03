import type { EntityManager } from 'typeorm';
import { Vote } from '../entities/Vote.js';
import type { VoteDirection } from '../ranking/vote-rules.js';

export interface VoteSummary {
  voteCount: number;
  myVote: VoteDirection | null;
}

export async function getVoteSummary(
  manager: EntityManager,
  modelId: number,
  userId: number | null,
): Promise<VoteSummary> {
  const repository = manager.getRepository(Vote);

  const voteCount = await repository.countBy({ modelId });

  if (userId === null) {
    return { voteCount, myVote: null };
  }

  const vote = await repository.findOneBy({
    modelId,
    userId,
  });

  return {
    voteCount,
    myVote: vote?.direction ?? null,
  };
}
