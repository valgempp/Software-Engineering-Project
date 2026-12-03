import { describe, expect, it } from 'vitest';
import { extractBenchmarkRows, parseNewsFeed } from './providers.js';

describe('external providers', () => {
  it('uses only raw proportions and converts them to percent', () => {
    expect(
      extractBenchmarkRows({
        fullname: 'org/model',
        'BBH Raw': 0.6,
        BBH: 99,
        'GPQA Raw': -1,
        'MMLU-PRO Raw': null,
      }),
    ).toEqual([{ model: 'org/model', benchmark: 'BBH', value: 60, unit: '%' }]);
  });

  it('ignores flagged models', () => {
    expect(
      extractBenchmarkRows({
        fullname: 'org/model',
        Flagged: true,
        'BBH Raw': 0.6,
      }),
    ).toEqual([]);
  });

  it('reads RSS titles, links and publication dates', () => {
    expect(
      parseNewsFeed(
        '<rss><channel><item><title>A &amp; B</title><link>https://example.com/a</link><pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>',
      ),
    ).toEqual([
      {
        title: 'A & B',
        url: 'https://example.com/a',
        publishedAt: 'Tue, 01 Dec 2026 10:00:00 GMT',
      },
    ]);
  });
});
