import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { DataSource, EntityManager } from 'typeorm';
import { executeVote } from './execute-vote.js';

const mocks = vi.hoisted(() => ({
  findVote: vi.fn(),
  saveVote: vi.fn(),
  deleteVote: vi.fn(),
  recalculate: vi.fn(),
}));

vi.mock('./vote-store.js', () => ({
  TypeOrmVoteStore: class {
    findVote = mocks.findVote;
    saveVote = mocks.saveVote;
    deleteVote = mocks.deleteVote;
  },
}));

vi.mock('./recalculate-community-rankings.js', () => ({
  recalculateCommunityRankings: mocks.recalculate,
}));

function createFakeDb() {
  const manager = {} as EntityManager;

  const transaction = vi.fn(
    async <T>(callback: (manager: EntityManager) => Promise<T>) =>
      callback(manager),
  );

  const db = { transaction } as unknown as DataSource;

  return { db, manager, transaction };
}

describe('executeVote transaction', () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.findVote.mockResolvedValue(null);
    mocks.saveVote.mockResolvedValue(undefined);
    mocks.deleteVote.mockResolvedValue(undefined);
    mocks.recalculate.mockResolvedValue(undefined);
  });

  it('creates a vote and recalculates within a transaction', async () => {
    const { db, manager, transaction } = createFakeDb();

    const result = await executeVote(db, 1, 10, 'UP');

    expect(result).toBe('UP');
    expect(transaction).toHaveBeenCalledOnce();
    expect(mocks.saveVote).toHaveBeenCalledWith(1, 10, 'UP');
    expect(mocks.recalculate).toHaveBeenCalledWith(manager);
  });

  it('removes an existing vote inside the transaction', async () => {
    const { db } = createFakeDb();
    mocks.findVote.mockResolvedValue('UP');

    const result = await executeVote(db, 1, 10, 'UP');

    expect(result).toBeNull();
    expect(mocks.deleteVote).toHaveBeenCalledWith(1, 10);
    expect(mocks.recalculate).toHaveBeenCalledOnce();
  });

  it('propagates a ranking error through the transaction', async () => {
    const { db, transaction } = createFakeDb();
    mocks.recalculate.mockRejectedValue(new Error('Ranking failed'));

    await expect(executeVote(db, 1, 10, 'UP')).rejects.toThrow(
      'Ranking failed',
    );

    expect(transaction).toHaveBeenCalledOnce();
    expect(mocks.saveVote).toHaveBeenCalledOnce();
    expect(mocks.recalculate).toHaveBeenCalledOnce();
  });

  it('does not recalculate when saving fails', async () => {
    const { db } = createFakeDb();
    mocks.saveVote.mockRejectedValue(new Error('Save failed'));

    await expect(executeVote(db, 1, 10, 'UP')).rejects.toThrow('Save failed');

    expect(mocks.recalculate).not.toHaveBeenCalled();
  });
});
