import { describe, expect, it, vi } from 'vitest';
import type { DataSource } from 'typeorm';
import { LLMModel } from '../entities/LLMModel.js';
import { createVoteDependencies } from './vote-dependencies.js';

const mocks = vi.hoisted(() => ({
  executeVote: vi.fn(),
}));

vi.mock('../ranking/execute-vote.js', () => ({
  executeVote: mocks.executeVote,
}));

function setup() {
  const findOneBy = vi.fn();
  const getRepository = vi.fn().mockReturnValue({ findOneBy });
  const db = { getRepository } as unknown as DataSource;
  const resolveUser = vi.fn().mockResolvedValue({ id: 7, active: true });

  const dependencies = createVoteDependencies(db, resolveUser);

  return { dependencies, findOneBy, getRepository, resolveUser };
}

describe('createVoteDependencies', () => {
  it('uses the supplied session resolver', async () => {
    const { dependencies, resolveUser } = setup();

    const user = await dependencies.resolveUser('aimc_session=test');

    expect(resolveUser).toHaveBeenCalledWith('aimc_session=test');
    expect(user).toEqual({ id: 7, active: true });
  });

  it('finds a model by slug', async () => {
    const { dependencies, findOneBy, getRepository } = setup();
    findOneBy.mockResolvedValue({ id: 10 });

    const model = await dependencies.findModel('test-model');

    expect(getRepository).toHaveBeenCalledWith(LLMModel);
    expect(findOneBy).toHaveBeenCalledWith({ slug: 'test-model' });
    expect(model).toEqual({ id: 10 });
  });

  it('returns null when the model does not exist', async () => {
    const { dependencies, findOneBy } = setup();
    findOneBy.mockResolvedValue(null);

    expect(await dependencies.findModel('unknown')).toBeNull();
  });

  it('delegates voting to the transaction service', async () => {
    const { dependencies } = setup();
    mocks.executeVote.mockResolvedValue('UP');

    const result = await dependencies.executeVote(7, 10, 'UP');

    expect(mocks.executeVote).toHaveBeenCalledWith(
      expect.anything(),
      7,
      10,
      'UP',
    );
    expect(result).toBe('UP');
  });
});
