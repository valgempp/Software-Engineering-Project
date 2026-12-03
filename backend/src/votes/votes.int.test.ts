import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import request from 'supertest';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { TypeOrmAuthStore } from '../auth/auth-store.js';
import { CatalogService } from '../catalog/catalog-service.js';
import { createDataSource } from '../db/data-source.js';
import { seedDemoData } from '../db/seed/seed-demo-data.js';
import { User, UserStatus } from '../entities/User.js';
import { Vote } from '../entities/Vote.js';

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
  request(
    createApp({
      catalog: new CatalogService(db),
      rankingDb: db,
      auth: {
        store: new TypeOrmAuthStore(db),
        secret: 'integration-secret-with-32-characters',
      },
    }),
  );

const modelUrl = '/api/models/aurora-atlas-demo';

function sessionCookie(response: request.Response): string {
  const cookies = response.headers['set-cookie'] as string[] | undefined;
  return (
    cookies?.find((c) => c.startsWith('aimc_session='))?.split(';')[0] ?? ''
  );
}

describe('community voting with PostgreSQL', () => {
  let cookie: string;

  it('registers a user and starts with zero votes', async () => {
    const registered = await api().post('/api/auth/register').send({
      email: 'voter@example.com',
      username: 'voter',
      password: 'correct horse',
      privacyAccepted: true,
    });

    expect(registered.status).toBe(201);
    cookie = sessionCookie(registered);
    expect(cookie).not.toBe('');

    const detail = await api().get(modelUrl).set('Cookie', cookie);

    expect(detail.status).toBe(200);
    expect(detail.body).toMatchObject({
      voteCount: 0,
      myVote: null,
    });
  });

  it('creates a vote and returns the updated summary', async () => {
    const voted = await api()
      .post(`${modelUrl}/vote`)
      .set('Cookie', cookie)
      .send({ direction: 'UP' });

    expect(voted.status).toBe(200);
    expect(voted.body).toEqual({ myVote: 'UP' });

    const detail = await api().get(modelUrl).set('Cookie', cookie);

    expect(detail.body).toMatchObject({
      voteCount: 1,
      myVote: 'UP',
      communityScore: 100,
      communityRank: null,
    });

    expect(await db.getRepository(Vote).count()).toBe(1);
  });

  it('removes a vote when clicking the same direction again', async () => {
    const voted = await api()
      .post(`${modelUrl}/vote`)
      .set('Cookie', cookie)
      .send({ direction: 'UP' });

    expect(voted.status).toBe(200);
    expect(voted.body).toEqual({ myVote: null });

    const detail = await api().get(modelUrl).set('Cookie', cookie);

    expect(detail.body).toMatchObject({
      voteCount: 0,
      myVote: null,
      communityScore: null,
      communityRank: null,
    });

    expect(await db.getRepository(Vote).count()).toBe(0);
  });

  it('rejects visitors and blocked users', async () => {
    const visitor = await api()
      .post(`${modelUrl}/vote`)
      .send({ direction: 'UP' });

    expect(visitor.status).toBe(401);

    await db
      .getRepository(User)
      .update({ username: 'voter' }, { status: UserStatus.BLOCKED });

    const blocked = await api()
      .post(`${modelUrl}/vote`)
      .set('Cookie', cookie)
      .send({ direction: 'UP' });

    expect(blocked.status).toBe(401);
    expect(await db.getRepository(Vote).count()).toBe(0);
  });
});
