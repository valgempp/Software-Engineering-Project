import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import request from 'supertest';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { adminAuth, adminCookie } from '../auth/test-admin-session.js';
import { TypeOrmBenchmarkStore } from '../benchmarks/benchmark-store.js';
import { CatalogService } from '../catalog/catalog-service.js';
import { createDataSource } from '../db/data-source.js';
import { seedDemoData } from '../db/seed/seed-demo-data.js';
import { LLMModel } from '../entities/index.js';

let container: StartedPostgreSqlContainer;
let db: DataSource;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:17-alpine').start();

  db = await createDataSource({
    host: container.getHost(),
    port: container.getPort(),
    database: container.getDatabase(),
    username: container.getUsername(),
    password: container.getPassword(),
  }).initialize();

  await db.runMigrations();
  await seedDemoData(db);
});

afterAll(async () => {
  await db?.destroy();
  await container?.stop();
});

const api = () =>
  request
    .agent(
      createApp({
        auth: adminAuth,
        catalog: new CatalogService(db),
        benchmarks: new TypeOrmBenchmarkStore(db),
        rankingDb: db,
      }),
    )
    .set('Cookie', adminCookie);

async function getModel(slug: string) {
  return db.getRepository(LLMModel).findOneByOrFail({ slug });
}

describe('RankingService with PostgreSQL', () => {
  it('updates ranks after POST, PUT and DELETE', async () => {
    const lumen = 'aurora-lumen-2-demo';
    const drift = 'borealis-drift-demo';

    // Both models start with two benchmarks.
    expect((await getModel(lumen)).benchmarkRank).toBeNull();
    expect((await getModel(drift)).benchmarkRank).toBeNull();

    // Add a third distinct benchmark to each model.
    const first = await api().post('/api/benchmarks').send({
      modelSlug: lumen,
      benchmarkName: 'Demo Third Benchmark',
      score: 60,
    });
    expect(first.status).toBe(201);

    const second = await api().post('/api/benchmarks').send({
      modelSlug: drift,
      benchmarkName: 'Demo Third Benchmark',
      score: 90,
    });
    expect(second.status).toBe(201);

    expect((await getModel(drift)).benchmarkRank).toBe(1);
    expect((await getModel(lumen)).benchmarkRank).toBe(2);

    // Increase Lumen's score: it must become first.
    const updated = await api()
      .put(`/api/benchmarks/${(first.body as { id: string }).id}`)
      .send({ score: 100 });

    expect(updated.status).toBe(200);
    expect((await getModel(lumen)).benchmarkRank).toBe(1);
    expect((await getModel(drift)).benchmarkRank).toBe(2);

    // Verify that the ranking API reflects the saved positions.
    const ranking = await api().get('/api/rankings?type=benchmark');
    expect(ranking.status).toBe(200);
    expect(
      (
        ranking.body as {
          models: Array<{
            slug: string;
            rank: number | null;
            score: number | null;
          }>;
        }
      ).models[0],
    ).toMatchObject({
      slug: lumen,
      rank: 1,
      score: 78.55,
    });

    // Remove the third benchmark: Lumen becomes unranked.
    const deleted = await api().delete(
      `/api/benchmarks/${(first.body as { id: string }).id}`,
    );
    expect(deleted.status).toBe(204);

    expect((await getModel(lumen)).benchmarkRank).toBeNull();
    expect((await getModel(drift)).benchmarkRank).toBe(1);
  });

  it('rolls back benchmark creation when ranking update fails', async () => {
    const slug = 'aurora-lumen-2-demo';

    const before = await api().get('/api/benchmarks');
    const modelBefore = await getModel(slug);

    // Reject any non-null rank for this model.
    await db.query(`
      ALTER TABLE models
      ADD CONSTRAINT test_ranking_rollback
      CHECK (slug <> 'aurora-lumen-2-demo' OR benchmark_rank IS NULL)
    `);

    try {
      const response = await api().post('/api/benchmarks').send({
        modelSlug: slug,
        benchmarkName: 'Demo Rollback Benchmark',
        score: 100,
      });

      expect(response.status).toBe(500);

      const after = await api().get('/api/benchmarks');
      const modelAfter = await getModel(slug);

      expect(after.body).toEqual(before.body);
      expect(modelAfter.benchmarkScore).toBe(modelBefore.benchmarkScore);
      expect(modelAfter.benchmarkRank).toBe(modelBefore.benchmarkRank);
    } finally {
      await db.query(
        'ALTER TABLE models DROP CONSTRAINT test_ranking_rollback',
      );
    }
  });
});
