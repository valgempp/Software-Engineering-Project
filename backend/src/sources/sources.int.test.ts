import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import express from 'express';
import request from 'supertest';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createDataSource } from '../db/data-source.js';
import { Source } from '../entities/Source.js';
import { sourcesRouter } from './sources-routes.js';
import { errorHandler } from '../errors.js';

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
});

afterAll(async () => {
  await db?.destroy();
  await container?.stop();
});

it('persists source CRUD in PostgreSQL', async () => {
  const repository = db.getRepository(Source);
  const api = request(
    express()
      .use(express.json())
      .use('/api/sources', sourcesRouter(repository))
      .use(errorHandler),
  );
  const input = {
    name: 'Integration source',
    url: 'https://example.com/feed',
    type: 'NEWS',
  };
  await api.post('/api/sources').send(input).expect(201);
  const source = await repository.findOneByOrFail({ name: input.name });
  const path = '/api/sources/' + source.id;
  await api.get('/api/sources').expect(200);
  await api.get(path).expect(200);
  await api
    .put(path)
    .send({ ...input, name: 'Updated source' })
    .expect(200);
  expect((await repository.findOneByOrFail({ id: source.id })).name).toBe(
    'Updated source',
  );
  await api.delete(path).expect(204);
  expect(await repository.findOneBy({ id: source.id })).toBeNull();
  await api.get(path).expect(404);
});
