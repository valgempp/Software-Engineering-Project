import type { DataSource } from 'typeorm';
import { LLMModel } from '../entities/LLMModel.js';
import { executeVote } from '../ranking/execute-vote.js';
import type { VoteDependencies } from './vote-routes.js';

type ResolveUser = VoteDependencies['resolveUser'];

export function createVoteDependencies(
  db: DataSource,
  resolveUser: ResolveUser,
): VoteDependencies {
  return {
    resolveUser,

    async findModel(slug) {
      const model = await db.getRepository(LLMModel).findOneBy({ slug });

      return model ? { id: model.id } : null;
    },

    async executeVote(userId, modelId, direction) {
      return executeVote(db, userId, modelId, direction);
    },
  };
}
