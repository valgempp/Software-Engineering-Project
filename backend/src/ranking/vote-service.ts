import { nextVote, type VoteDirection } from './vote-rules.js';

export interface VoteStore {
  findVote(userId: number, modelId: number): Promise<VoteDirection | null>;

  saveVote(
    userId: number,
    modelId: number,
    direction: VoteDirection,
  ): Promise<void>;

  deleteVote(userId: number, modelId: number): Promise<void>;
}

export type RecalculateCommunityRanking = (modelId: number) => Promise<void>;

export async function castVote(
  store: VoteStore,
  recalculate: RecalculateCommunityRanking,
  userId: number,
  modelId: number,
  requested: VoteDirection,
): Promise<VoteDirection | null> {
  const current = await store.findVote(userId, modelId);
  const updated = nextVote(current, requested);

  if (updated === null) {
    await store.deleteVote(userId, modelId);
  } else {
    await store.saveVote(userId, modelId, updated);
  }

  await recalculate(modelId);

  return updated;
}
