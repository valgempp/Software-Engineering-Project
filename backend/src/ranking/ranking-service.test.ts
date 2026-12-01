import { describe, expect, it } from 'vitest';
import {
  calculateBenchmarkScore,
  calculateBenchmarkRanking,
} from './ranking-service.js';

describe('RankingService', () => {
  it('calculates the average of three benchmark scores', () => {
    const scores = [70, 80, 90];

    const result = calculateBenchmarkScore(scores);

    expect(result).toBe(80);
  });

  it('returns null when no benchmark scores exist', () => {
    expect(calculateBenchmarkScore([])).toBeNull();
  });

  it('calculates a score even with only one benchmark', () => {
    expect(calculateBenchmarkScore([75])).toBe(75);
  });

  it('calculates a decimal average', () => {
    expect(calculateBenchmarkScore([70, 80, 85])).toBeCloseTo(78.33, 2);
  });
});

describe('benchmark ranking', () => {
  it('ranks eligible models by descending average score', () => {
    const models = [
      { id: 1, name: 'Beta', scores: [70, 80, 90] },
      { id: 2, name: 'Alpha', scores: [90, 85, 95] },
    ];

    const result = calculateBenchmarkRanking(models);

    expect(result).toEqual([
      { id: 2, score: 90, rank: 1 },
      { id: 1, score: 80, rank: 2 },
    ]);
  });

  it('does not rank models with fewer than three benchmarks', () => {
    const models = [
      { id: 1, name: 'Gamma', scores: [95, 95] },
      { id: 2, name: 'Alpha', scores: [80, 80, 80] },
    ];

    const result = calculateBenchmarkRanking(models);

    expect(result).toContainEqual({ id: 1, score: 95, rank: null });
    expect(result).toContainEqual({ id: 2, score: 80, rank: 1 });
  });

  it('leaves score and rank null when no benchmarks exist', () => {
    const result = calculateBenchmarkRanking([
      { id: 1, name: 'Delta', scores: [] },
    ]);

    expect(result).toEqual([{ id: 1, score: null, rank: null }]);
  });
});

describe('ranking edge cases', () => {
  it('uses benchmark count to break equal averages', () => {
    const result = calculateBenchmarkRanking([
      { id: 1, name: 'Alpha', scores: [80, 80, 80] },
      { id: 2, name: 'Beta', scores: [80, 80, 80, 80] },
    ]);

    expect(result[0]).toEqual({ id: 2, score: 80, rank: 1 });
    expect(result[1]).toEqual({ id: 1, score: 80, rank: 2 });
  });

  it('uses the model name when scores and counts are equal', () => {
    const result = calculateBenchmarkRanking([
      { id: 2, name: 'Zulu', scores: [80, 80, 80] },
      { id: 1, name: 'Alpha', scores: [80, 80, 80] },
    ]);

    expect(result[0]?.id).toBe(1);
    expect(result[1]?.id).toBe(2);
  });

  it('does not use invalid scores in the average', () => {
    expect(calculateBenchmarkScore([70, 80, Number.NaN, 110])).toBe(75);
  });

  it('does not rank a model with fewer than three valid scores', () => {
    const result = calculateBenchmarkRanking([
      { id: 1, name: 'Alpha', scores: [80, 90, Number.NaN] },
    ]);

    expect(result).toEqual([{ id: 1, score: 85, rank: null }]);
  });
});
