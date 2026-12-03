import { describe, expect, it, vi } from 'vitest';
import type { EntityManager } from 'typeorm';
import { getVoteSummary } from './vote-summary.js';
import { Vote } from '../entities/Vote.js';

function setup() {
  const countBy = vi.fn().mockResolvedValue(0);
  const findOneBy = vi.fn().mockResolvedValue(null);
  const getRepository = vi.fn().mockReturnValue({
    countBy,
    findOneBy,
  });

  const manager = { getRepository } as unknown as EntityManager;

  return { manager, countBy, findOneBy, getRepository };
}

describe('getVoteSummary', () => {
  it('counts votes without requiring authentication', async () => {
    const { manager, countBy, findOneBy, getRepository } = setup();
    countBy.mockResolvedValue(12);

    const result = await getVoteSummary(manager, 10, null);

    expect(result).toEqual({ voteCount: 12, myVote: null });
    expect(getRepository).toHaveBeenCalledWith(Vote);
    expect(countBy).toHaveBeenCalledWith({ modelId: 10 });
    expect(findOneBy).not.toHaveBeenCalled();
  });

  it('returns the authenticated user vote', async () => {
    const { manager, countBy, findOneBy } = setup();
    countBy.mockResolvedValue(5);
    findOneBy.mockResolvedValue({ direction: 'UP' });

    const result = await getVoteSummary(manager, 10, 7);

    expect(result).toEqual({ voteCount: 5, myVote: 'UP' });
    expect(findOneBy).toHaveBeenCalledWith({
      modelId: 10,
      userId: 7,
    });
  });

  it('returns null when the user has not voted', async () => {
    const { manager } = setup();

    const result = await getVoteSummary(manager, 10, 7);

    expect(result).toEqual({ voteCount: 0, myVote: null });
  });
});
