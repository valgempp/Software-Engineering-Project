import type { DataSource } from 'typeorm';
import { LLMModel } from '../entities/LLMModel.js';
import { getVoteSummary } from './vote-summary.js';
import type { ModelVoteLookup } from '../controllers/catalog-controller.js';

type ResolveUser = (
  cookieHeader: string | undefined,
) => Promise<{ id: number; active: boolean } | null>;

export function createModelVoteLookup(
  db: DataSource,
  resolveUser: ResolveUser,
): ModelVoteLookup {
  return async (slug, cookieHeader) => {
    const model = await db.getRepository(LLMModel).findOneBy({ slug });

    if (!model) {
      throw new Error('Model not found');
    }

    const user = await resolveUser(cookieHeader);

    return getVoteSummary(db.manager, model.id, user?.active ? user.id : null);
  };
}
