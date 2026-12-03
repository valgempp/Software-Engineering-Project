import { describe, expect, it } from 'vitest';
import type { ModelDetail } from '@aimc/shared';
import { withVoteSummary } from './model-vote-detail.js';

const model: ModelDetail = {
  name: 'Test Model',
  slug: 'test-model',
  releaseDate: null,
  lab: { name: 'Test Lab', logoUrl: null },
  benchmarkScore: null,
  benchmarkRank: null,
  communityScore: null,
  communityRank: null,
  benchmarks: [],
};

describe('withVoteSummary', () => {
  it('adds the vote count and current user vote', () => {
    const result = withVoteSummary(model, {
      voteCount: 12,
      myVote: 'UP',
    });

    expect(result.voteCount).toBe(12);
    expect(result.myVote).toBe('UP');
    expect(result.name).toBe('Test Model');
  });

  it('supports visitors without a vote', () => {
    const result = withVoteSummary(model, {
      voteCount: 5,
      myVote: null,
    });

    expect(result.voteCount).toBe(5);
    expect(result.myVote).toBeNull();
  });

  it('does not modify the original model', () => {
    const result = withVoteSummary(model, {
      voteCount: 0,
      myVote: null,
    });

    expect(result).not.toBe(model);
    expect(model).not.toHaveProperty('voteCount');
  });
});
