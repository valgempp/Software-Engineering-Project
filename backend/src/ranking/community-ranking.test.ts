import { describe, expect, it } from 'vitest';
import {
  calculateCommunityScore,
  calculateCommunityRanking,
} from './community-ranking.js';

describe('community score', () => {
  it('calculates the percentage of positive votes', () => {
    expect(calculateCommunityScore(8, 2)).toBe(80);
  });

  it('returns null when there are no votes', () => {
    expect(calculateCommunityScore(0, 0)).toBeNull();
  });

  it('returns 0 when all votes are negative', () => {
    expect(calculateCommunityScore(0, 10)).toBe(0);
  });

  it('returns 100 when all votes are positive', () => {
    expect(calculateCommunityScore(10, 0)).toBe(100);
  });
});

describe('community ranking', () => {
  it('ranks eligible models by descending score', () => {
    const result = calculateCommunityRanking([
      { id: 1, name: 'Alpha', up: 8, down: 2 },
      { id: 2, name: 'Beta', up: 9, down: 1 },
    ]);

    expect(result).toEqual([
      { id: 2, score: 90, rank: 1 },
      { id: 1, score: 80, rank: 2 },
    ]);
  });

  it('does not rank models with fewer than 10 votes', () => {
    const result = calculateCommunityRanking([
      { id: 1, name: 'Alpha', up: 9, down: 0 },
    ]);

    expect(result).toEqual([
      { id: 1, score: 100, rank: null },
    ]);
  });

  it('uses the vote count to break ties', () => {
    const result = calculateCommunityRanking([
      { id: 1, name: 'Alpha', up: 8, down: 2 },
      { id: 2, name: 'Beta', up: 16, down: 4 },
    ]);

    expect(result).toEqual([
      { id: 2, score: 80, rank: 1 },
      { id: 1, score: 80, rank: 2 },
    ]);
  });

  it('removes the rank when the vote count falls below 10', () => {
    const result = calculateCommunityRanking([
      { id: 1, name: 'Alpha', up: 7, down: 2 },
    ]);

    expect(result[0]).toEqual({
      id: 1,
      score: 77.77777777777779,
      rank: null,
    });
  });

  it('does not give a rank or score to a model without votes', () => {
    const result = calculateCommunityRanking([
      { id: 1, name: 'Alpha', up: 0, down: 0 },
    ]);

    expect(result).toEqual([
      { id: 1, score: null, rank: null },
    ]);
  });
});
