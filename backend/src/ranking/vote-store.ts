import type { EntityManager } from 'typeorm';
import { Vote } from '../entities/Vote.js';
import type { VoteStore } from './vote-service.js';
import type { VoteDirection } from './vote-rules.js';

export class TypeOrmVoteStore implements VoteStore {
  constructor(private readonly manager: EntityManager) {}

  async findVote(
    userId: number,
    modelId: number,
  ): Promise<VoteDirection | null> {
    const vote = await this.manager.getRepository(Vote).findOneBy({
      userId,
      modelId,
    });

    return vote?.direction ?? null;
  }

  async saveVote(
    userId: number,
    modelId: number,
    direction: VoteDirection,
  ): Promise<void> {
    await this.manager
      .getRepository(Vote)
      .upsert({ userId, modelId, direction }, ['userId', 'modelId']);
  }

  async deleteVote(userId: number, modelId: number): Promise<void> {
    await this.manager.getRepository(Vote).delete({
      userId,
      modelId,
    });
  }
}
