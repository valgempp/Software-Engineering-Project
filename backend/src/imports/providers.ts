import { z } from 'zod';
import type { Importer } from './import-service.js';

export const NEWS_URL = 'https://huggingface.co/blog/feed.xml';
export const BENCHMARK_URL =
  'https://huggingface.co/datasets/open-llm-leaderboard/contents';
const endpoint = 'https://datasets-server.huggingface.co/rows';

async function download(url: string): Promise<Response> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(30000),
    redirect: 'error',
  });
  if (!response.ok) throw new Error('Source HTTP status ' + response.status);
  return response;
}

function decodeXml(value: string): string {
  return value
    .replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1')
    .replace(/&(?:amp|lt|gt|quot|apos|#39);/g, (entity) => {
      const replacements: Record<string, string> = {
        '&amp;': '&',
        '&lt;': '<',
        '&gt;': '>',
        '&quot;': '"',
        '&apos;': "'",
        '&#39;': "'",
      };
      return replacements[entity] ?? entity;
    });
}

// Extract only the fixed, known RSS feed format. No external entities are resolved.
export function parseNewsFeed(xml: string): unknown[] {
  return Array.from(
    xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g),
    (match) => {
      const field = (name: string) => {
        const pattern = new RegExp(
          '<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + name + '>',
        );
        return decodeXml(pattern.exec(match[1] ?? '')?.[1]?.trim() ?? '');
      };
      return {
        title: field('title'),
        url: field('link'),
        publishedAt: field('pubDate'),
      };
    },
  );
}

const pageSchema = z.object({
  rows: z.array(z.object({ row: z.record(z.string(), z.unknown()) })),
  num_rows_total: z.number().int().nonnegative(),
});
const metrics = ['IFEval', 'BBH', 'MATH Lvl 5', 'GPQA', 'MUSR', 'MMLU-PRO'];

// Raw accuracy is a proportion; multiplying by 100 only changes its unit.
// Never use the leaderboard's chance-normalized display scores.
export function extractBenchmarkRows(row: Record<string, unknown>): unknown[] {
  if (typeof row.fullname !== 'string' || row.Flagged === true) return [];
  return metrics.flatMap((name) => {
    const raw = row[name + ' Raw'];
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0 || raw > 1)
      return [];
    return [
      { model: row.fullname, benchmark: name, value: raw * 100, unit: '%' },
    ];
  });
}

const benchmarks: Importer = async () => {
  const results: unknown[] = [];
  for (let offset = 0; offset < 10000; offset += 100) {
    const params = new URLSearchParams({
      dataset: 'open-llm-leaderboard/contents',
      config: 'default',
      split: 'train',
      offset: String(offset),
      length: '100',
    });
    const page = pageSchema.parse(
      await (await download(endpoint + '?' + params.toString())).json(),
    );
    results.push(...page.rows.flatMap(({ row }) => extractBenchmarkRows(row)));
    if (offset + page.rows.length >= page.num_rows_total) return results;
    if (!page.rows.length) throw new Error('Incomplete leaderboard response');
  }
  throw new Error('Leaderboard exceeded import limit');
};
const news: Importer = async () =>
  parseNewsFeed(await (await download(NEWS_URL)).text());

export const approvedImporters: ReadonlyMap<string, Importer> = new Map([
  [BENCHMARK_URL, benchmarks],
  [NEWS_URL, news],
]);
