import { z } from 'zod';

const benchmark = z.object({
  model: z.string().trim().min(1).max(255),
  benchmark: z.string().trim().min(1).max(100),
  value: z.number().finite().min(0).max(100),
  unit: z.literal('%'),
});
const news = z.object({
  title: z.string().trim().min(1).max(500),
  url: z.url({ protocol: /^https?$/ }),
  publishedAt: z.string().refine((value) => Number.isFinite(Date.parse(value))),
});
export type BenchmarkRow = z.infer<typeof benchmark>;
export type NewsRow = z.infer<typeof news>;

export function benchmarkRows(rows: unknown[]): BenchmarkRow[] {
  return rows.flatMap((row) => {
    const result = benchmark.safeParse(row);
    return result.success ? [result.data] : [];
  });
}

export function newsRows(rows: unknown[]): NewsRow[] {
  return rows.flatMap((row) => {
    const result = news.safeParse(row);
    return result.success ? [result.data] : [];
  });
}
