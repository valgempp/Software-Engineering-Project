import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DataSource } from 'typeorm';
import { LLMModel } from '../entities/LLMModel.js';
import { createModelVoteLookup } from './model-vote-lookup.js';

const mocks = vi.hoisted(() => ({
  getVoteSummary: vi.fn(),
}));

vi.mock('./vote-summary.js', () => ({
  getVoteSummary: mocks.getVoteSummary,
}));

function setup(user: { id: number; active: boolean } | null = null) {
  const findOneBy = vi.fn().mockResolvedValue({ id: 10 });
  const getRepository = vi.fn().mockReturnValue({ findOneBy });
  const manager = {};
  const db = { getRepository, manager } as unknown as DataSource;
  const resolveUser = vi.fn().mockResolvedValue(user);

  const lookup = createModelVoteLookup(db, resolveUser);

  return { lookup, findOneBy, getRepository, manager, resolveUser };
}

describe('createModelVoteLookup', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getVoteSummary.mockResolvedValue({
      voteCount: 12,
      myVote: null,
    });
  });

  it('returns vote count for visitors', async () => {
    const { lookup, getRepository, manager } = setup();

    const result = await lookup('test-model', undefined);

    expect(result).toEqual({ voteCount: 12, myVote: null });
    expect(getRepository).toHaveBeenCalledWith(LLMModel);
    expect(mocks.getVoteSummary).toHaveBeenCalledWith(manager, 10, null);
  });

  it('uses the authenticated user ID', async () => {
    const { lookup, manager, resolveUser } = setup({
      id: 7,
      active: true,
    });

    await lookup('test-model', 'aimc_session=test');

    expect(resolveUser).toHaveBeenCalledWith('aimc_session=test');
    expect(mocks.getVoteSummary).toHaveBeenCalledWith(manager, 10, 7);
  });

  it('ignores inactive users', async () => {
    const { lookup, manager } = setup({
      id: 7,
      active: false,
    });

    await lookup('test-model', undefined);

    expect(mocks.getVoteSummary).toHaveBeenCalledWith(manager, 10, null);
  });

  it('does not query votes for an unknown model', async () => {
    const { lookup, findOneBy } = setup();
    findOneBy.mockResolvedValue(null);

    await expect(lookup('unknown', undefined)).rejects.toThrow(
      'Model not found',
    );

    expect(mocks.getVoteSummary).not.toHaveBeenCalled();
  });
});
