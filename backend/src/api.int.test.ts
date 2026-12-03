import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import request from 'supertest';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import {
  type BenchmarkEntry,
  TypeOrmBenchmarkStore,
} from './benchmarks/benchmark-store.js';
import { adminAuth, adminCookie } from './auth/test-admin-session.js';
import { CatalogService } from './catalog/catalog-service.js';
import { createDataSource } from './db/data-source.js';
import { seedDemoData } from './db/seed/seed-demo-data.js';
import { Score, Source } from './entities/index.js';
import { SavedComparison } from './entities/SavedComparison.js';

// One PostgreSQL 17 container for the routes that have no integration test of their own:
// saved comparisons, live comparisons and the benchmark scores CRUD (requires Docker).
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

describe('saved comparisons on PostgreSQL', () => {
  it('stores, replaces and deletes a comparison, keeping the model order', async () => {
    const created = await api()
      .post('/api/saved-comparisons')
      .send({
        name: 'Demo',
        models: ['borealis-drift-demo', 'aurora-atlas-demo'],
      });
    const { id } = created.body as SavedComparison;
    const stored = await api().get(`/api/saved-comparisons/${id}`);
    const replaced = await api()
      .put(`/api/saved-comparisons/${id}`)
      .send({
        name: 'Demo 2',
        models: [
          'aurora-atlas-demo',
          'borealis-ember-demo',
          'borealis-drift-demo',
        ],
      });
    const afterReplace = await api().get(`/api/saved-comparisons/${id}`);
    const deleted = await api().delete(`/api/saved-comparisons/${id}`);
    const afterDelete = await api().get(`/api/saved-comparisons/${id}`);

    expect(created.status).toBe(201);
    expect(created.headers.location).toBe(`/api/saved-comparisons/${id}`);
    expect(stored.body).toEqual({
      id,
      name: 'Demo',
      models: ['borealis-drift-demo', 'aurora-atlas-demo'],
    });
    expect(replaced.status).toBe(200);
    expect(afterReplace.body).toEqual({
      id,
      name: 'Demo 2',
      models: [
        'aurora-atlas-demo',
        'borealis-ember-demo',
        'borealis-drift-demo',
      ],
    });
    expect(deleted.status).toBe(204);
    expect(afterDelete.status).toBe(404);
  });

  it('stores nothing when a model does not exist', async () => {
    const before = await db.getRepository(SavedComparison).count();

    const res = await api()
      .post('/api/saved-comparisons')
      .send({ name: 'Ghost', models: ['aurora-atlas-demo', 'ghost-demo'] });

    expect(res.status).toBe(404);
    expect(await db.getRepository(SavedComparison).count()).toBe(before);
  });

  it('returns 404 when replacing or deleting an unknown comparison', async () => {
    const replaced = await api()
      .put('/api/saved-comparisons/999999')
      .send({
        name: 'Ghost',
        models: ['aurora-atlas-demo', 'borealis-ember-demo'],
      });
    const deleted = await api().delete('/api/saved-comparisons/999999');

    expect(replaced.status).toBe(404);
    expect(deleted.status).toBe(404);
  });
});

describe('live comparison on PostgreSQL', () => {
  it('returns the stored scores of each model, in the requested order', async () => {
    const res = await api().get(
      '/api/comparisons?models=borealis-drift-demo,borealis-ember-demo',
    );

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      models: [
        {
          slug: 'borealis-drift-demo',
          name: 'Borealis Drift (demo)',
          lab: 'Borealis Demo Lab',
          releaseDate: '2026-06-30',
          benchmarks: [
            { benchmark: 'Demo Coding Set', value: 87 },
            { benchmark: 'Demo Reasoning Set', value: 45.75 },
          ],
        },
        {
          slug: 'borealis-ember-demo',
          name: 'Borealis Ember (demo)',
          lab: 'Borealis Demo Lab',
          releaseDate: null,
          benchmarks: [],
        },
      ],
    });
  });

  it('names the first unknown model', async () => {
    const res = await api().get(
      '/api/comparisons?models=aurora-atlas-demo,ghost-demo',
    );

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Unknown model: ghost-demo' });
  });
});

describe('benchmark scores on PostgreSQL', () => {
  it('stores a score with a new source and returns it by id and in the list', async () => {
    const created = await api().post('/api/benchmarks').send({
      modelSlug: 'borealis-ember-demo',
      benchmarkName: 'Demo Coding Set',
      score: 70,
      source: 'Integration source',
    });
    const { id } = created.body as BenchmarkEntry;
    const byId = await api().get(`/api/benchmarks/${id}`);
    const list = await api().get('/api/benchmarks');

    expect(created.status).toBe(201);
    expect(byId.body).toEqual({
      id,
      modelSlug: 'borealis-ember-demo',
      benchmarkName: 'Demo Coding Set',
      score: 70,
      unit: '%',
      source: 'Integration source',
    });
    expect(list.body).toContainEqual(byId.body);
    expect(
      await db.getRepository(Source).existsBy({ name: 'Integration source' }),
    ).toBe(true);
  });

  it('replaces the score of a model and benchmark pair instead of duplicating it', async () => {
    const first = await api().post('/api/benchmarks').send({
      modelSlug: 'aurora-atlas-demo',
      benchmarkName: 'Demo Coding Set',
      score: 40,
    });
    const second = await api().post('/api/benchmarks').send({
      modelSlug: 'aurora-atlas-demo',
      benchmarkName: 'Demo Coding Set',
      score: 55,
    });
    const { id } = second.body as BenchmarkEntry;
    const stored = await api().get(`/api/benchmarks/${id}`);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body).toMatchObject({ id });
    expect(stored.body).toMatchObject({ score: 55 });
    expect(
      await db.getRepository(Score).countBy({
        model: { slug: 'aurora-atlas-demo' },
        benchmark: { name: 'Demo Coding Set' },
      }),
    ).toBe(1);
  });

  it('writes nothing for an unknown model', async () => {
    const before = await db.getRepository(Score).count();

    const res = await api().post('/api/benchmarks').send({
      modelSlug: 'ghost-demo',
      benchmarkName: 'Demo Coding Set',
      score: 50,
    });

    expect(res.status).toBe(404);
    expect(await db.getRepository(Score).count()).toBe(before);
  });

  it('returns 404 for a score that does not exist', async () => {
    const read = await api().get('/api/benchmarks/999999-999999');
    const updated = await api()
      .put('/api/benchmarks/999999-999999')
      .send({ score: 50 });
    const deleted = await api().delete('/api/benchmarks/999999-999999');

    expect(read.status).toBe(404);
    expect(updated.status).toBe(404);
    expect(deleted.status).toBe(404);
  });
});
