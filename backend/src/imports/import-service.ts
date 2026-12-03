import type { DataSource } from 'typeorm';
import { Benchmark, Score, Source, SourceType } from '../entities/index.js';
import { ModelAlias } from '../entities/ModelAlias.js';
import { News } from '../entities/News.js';
import { benchmarkRows, newsRows } from './import-validation.js';

export type Importer = (source: Source) => Promise<unknown[]>;

export class ImportService {
  private readonly running = new Set<number>();

  constructor(
    private readonly db: DataSource,
    private readonly importers: ReadonlyMap<string, Importer>,
    private readonly recalculate: () => Promise<void>,
  ) {}

  async run(source: Source): Promise<void> {
    if (this.running.has(source.id)) return;
    this.running.add(source.id);
    const started = new Date();
    try {
      const importer = this.importers.get(source.url);
      if (!importer) throw new Error('No approved importer for this source');
      const raw = await importer(source);
      await this.db.transaction(async (manager) => {
        if (source.type === SourceType.BENCHMARK) {
          const rows = benchmarkRows(raw);
          if (!rows.length) throw new Error('No valid benchmark percentages');
          const aliases = manager.getRepository(ModelAlias);
          const benchmarks = manager.getRepository(Benchmark);
          const scores = manager.getRepository(Score);
          for (const row of rows) {
            await aliases
              .createQueryBuilder()
              .insert()
              .values({
                sourceId: source.id,
                externalName: row.model,
              })
              .orIgnore()
              .execute();
            const alias = await aliases.findOneByOrFail({
              sourceId: source.id,
              externalName: row.model,
            });
            if (alias.modelId === null) continue;
            await benchmarks
              .createQueryBuilder()
              .insert()
              .values({
                name: row.benchmark,
                description: null,
              })
              .orIgnore()
              .execute();
            const benchmark = await benchmarks.findOneByOrFail({
              name: row.benchmark,
            });
            const previous = await scores.findOne({
              where: { modelId: alias.modelId, benchmarkId: benchmark.id },
              lock: { mode: 'pessimistic_write' },
            });
            if (previous && previous.fetchedAt > started) continue;
            await scores.save(
              scores.create({
                modelId: alias.modelId,
                benchmarkId: benchmark.id,
                source,
                value: row.value,
                fetchedAt: started,
              }),
            );
          }
        } else {
          const rows = newsRows(raw);
          if (!rows.length) throw new Error('No valid news items');
          const repository = manager.getRepository(News);
          for (const row of rows) {
            await repository
              .createQueryBuilder()
              .insert()
              .values({
                title: row.title,
                url: row.url,
                publishedAt: new Date(row.publishedAt),
                source,
              })
              .orIgnore()
              .execute();
          }
        }
        await manager.getRepository(Source).update(source.id, {
          lastSuccessAt: new Date(),
          lastError: null,
        });
      });
      if (source.type === SourceType.BENCHMARK) await this.recalculate();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown import error';
      await this.db.getRepository(Source).update(source.id, {
        lastError: message.slice(0, 1000),
      });
      console.error('Import failed', source.id, message);
    } finally {
      this.running.delete(source.id);
    }
  }

  async runType(type: SourceType): Promise<void> {
    const sources = await this.db.getRepository(Source).findBy({ type });
    for (const source of sources) {
      if (this.importers.has(source.url)) await this.run(source);
    }
  }
}
