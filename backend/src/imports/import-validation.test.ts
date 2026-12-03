import { describe, expect, it } from 'vitest';
import { benchmarkRows, newsRows } from './import-validation.js';

describe('import validation', () => {
  it('accepts only explicit percentage scores', () => {
    expect(
      benchmarkRows([
        { model: 'A', benchmark: 'B', value: 80, unit: '%' },
        { model: 'A', benchmark: 'C', value: 101, unit: '%' },
        { model: 'A', benchmark: 'D', value: 0.8, unit: 'ratio' },
      ]),
    ).toEqual([{ model: 'A', benchmark: 'B', value: 80, unit: '%' }]);
  });

  it('rejects unsafe article links and invalid dates', () => {
    expect(
      newsRows([
        {
          title: 'Article',
          url: 'https://example.com/a',
          publishedAt: '2026-01-01T00:00:00Z',
        },
        {
          title: 'Bad',
          url: 'javascript:alert(1)',
          publishedAt: '2026-01-01T00:00:00Z',
        },
        { title: 'Bad date', url: 'https://example.com/b', publishedAt: 'bad' },
      ]),
    ).toHaveLength(1);
  });
});
