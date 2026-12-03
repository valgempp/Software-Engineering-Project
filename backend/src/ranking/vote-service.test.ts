import { describe, expect, it, vi } from 'vitest';
import { castVote, type VoteStore } from './vote-service.js';
import type { VoteDirection } from './vote-rules.js';

function setup(initial: VoteDirection | null = null) {
  let current = initial;

  const store: VoteStore = {
    findVote: vi.fn(async () => current),
    saveVote: vi.fn(async (_userId, _modelId, direction) => {
      current = direction;
    }),
    deleteVote: vi.fn(async () => {
      current = null;
    }),
  };

  const recalculate = vi.fn(async () => {});

  return { store, recalculate };
}

describe('vote service', () => {
  it('creates a positive vote', async () => {
    const { store, recalculate } = setup();

    const result = await castVote(store, recalculate, 1, 10, 'UP');

    expect(result).toBe('UP');
    expect(store.saveVote).toHaveBeenCalledWith(1, 10, 'UP');
    expect(recalculate).toHaveBeenCalledOnce();
  });

  it('removes an existing vote when clicked again', async () => {
    const { store, recalculate } = setup('UP');

    const result = await castVote(store, recalculate, 1, 10, 'UP');

    expect(result).toBeNull();
    expect(store.deleteVote).toHaveBeenCalledWith(1, 10);
    expect(recalculate).toHaveBeenCalledOnce();
  });

  it('changes an UP vote to DOWN', async () => {
    const { store, recalculate } = setup('UP');

    const result = await castVote(store, recalculate, 1, 10, 'DOWN');

    expect(result).toBe('DOWN');
    expect(store.saveVote).toHaveBeenCalledWith(1, 10, 'DOWN');
    expect(recalculate).toHaveBeenCalledOnce();
  });

  it('does not recalculate if saving fails', async () => {
    const { store, recalculate } = setup();

    vi.mocked(store.saveVote).mockRejectedValueOnce(
      new Error('Database error'),
    );

    await expect(castVote(store, recalculate, 1, 10, 'UP')).rejects.toThrow(
      'Database error',
    );

    expect(recalculate).not.toHaveBeenCalled();
  });
});
