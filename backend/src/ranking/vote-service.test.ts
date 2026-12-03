import { describe, expect, it, vi } from 'vitest';
import { castVote, type VoteStore } from './vote-service.js';
import type { VoteDirection } from './vote-rules.js';

function setup(initial: VoteDirection | null = null) {
  let current = initial;

  const findVote = vi.fn(() => Promise.resolve(current));

  const saveVote = vi.fn(
    (
      _userId: number,
      _modelId: number,
      direction: VoteDirection,
    ): Promise<void> => {
      current = direction;
      return Promise.resolve();
    },
  );

  const deleteVote = vi.fn((): Promise<void> => {
    current = null;
    return Promise.resolve();
  });

  const store: VoteStore = {
    findVote,
    saveVote,
    deleteVote,
  };

  const recalculate = vi.fn(() => Promise.resolve());

  return { store, saveVote, deleteVote, recalculate };
}

describe('vote service', () => {
  it('creates a positive vote', async () => {
    const { store, saveVote, recalculate } = setup();

    const result = await castVote(store, recalculate, 1, 10, 'UP');

    expect(result).toBe('UP');
    expect(saveVote).toHaveBeenCalledWith(1, 10, 'UP');
    expect(recalculate).toHaveBeenCalledOnce();
  });

  it('removes an existing vote when clicked again', async () => {
    const { store, deleteVote, recalculate } = setup('UP');

    const result = await castVote(store, recalculate, 1, 10, 'UP');

    expect(result).toBeNull();
    expect(deleteVote).toHaveBeenCalledWith(1, 10);
    expect(recalculate).toHaveBeenCalledOnce();
  });

  it('changes an UP vote to DOWN', async () => {
    const { store, saveVote, recalculate } = setup('UP');

    const result = await castVote(store, recalculate, 1, 10, 'DOWN');

    expect(result).toBe('DOWN');
    expect(saveVote).toHaveBeenCalledWith(1, 10, 'DOWN');
    expect(recalculate).toHaveBeenCalledOnce();
  });

  it('does not recalculate if saving fails', async () => {
    const { store, saveVote, recalculate } = setup();

    saveVote.mockRejectedValueOnce(new Error('Database error'));

    await expect(castVote(store, recalculate, 1, 10, 'UP')).rejects.toThrow(
      'Database error',
    );

    expect(recalculate).not.toHaveBeenCalled();
  });
});
