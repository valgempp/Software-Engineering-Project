import type { EntityManager } from 'typeorm';
import { LLMModel } from '../entities/LLMModel.js';
import { Vote } from '../entities/Vote.js';
import { calculateCommunityRanking } from './community-ranking.js';

export async function recalculateCommunityRankings(
  manager: EntityManager,
): Promise<void> {
  const models = await manager.getRepository(LLMModel).find();
  const votes = await manager.getRepository(Vote).find();

  const ranking = calculateCommunityRanking(
    models.map((model) => ({
      id: model.id,
      name: model.name,
      up: votes.filter(
        (vote) => vote.modelId === model.id && vote.direction === 'UP',
      ).length,
      down: votes.filter(
        (vote) => vote.modelId === model.id && vote.direction === 'DOWN',
      ).length,
    })),
  );

  for (const result of ranking) {
    await manager.getRepository(LLMModel).update(result.id, {
      communityScore:
        result.score === null ? null : Math.round(result.score * 100) / 100,
      communityRank: result.rank,
    });
  }
}
