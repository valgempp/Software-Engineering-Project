import type { AuthUser } from '@aimc/shared';
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import request from 'supertest';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { CatalogService } from '../catalog/catalog-service.js';
import { createDataSource } from '../db/data-source.js';
import { User, UserStatus } from '../entities/User.js';
import { seedAdmin } from '../db/seed/seed-admin.js';
import { TypeOrmAuthStore } from './auth-store.js';

// Runs against a throwaway PostgreSQL 17 container: requires Docker.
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

function sessionCookie(res: request.Response): string {
  const cookies = res.headers['set-cookie'] as unknown as string[] | undefined;
  return (
    cookies?.find((c) => c.startsWith('aimc_session='))?.split(';')[0] ?? ''
  );
}

const register = (email: string, username: string) =>
  api().post('/api/auth/register').send({
    email,
    username,
    password: 'correct horse',
    privacyAccepted: true,
  });

describe('accounts on PostgreSQL', () => {
  it('registers an active user, logs them in and keeps the session', async () => {
    const created = await register('Alice@Example.com', 'alice');
    const me = await api()
      .get('/api/auth/me')
      .set('Cookie', sessionCookie(created));

    expect(created.status).toBe(201);
    expect(me.body).toEqual({
      id: (created.body as AuthUser).id,
      email: 'alice@example.com',
      username: 'alice',
      role: 'USER',
    });
    const stored = await db
      .getRepository(User)
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: 'alice@example.com' })
      .getOneOrFail();
    expect(stored.status).toBe(UserStatus.ACTIVE);
    expect(stored.privacyAcceptedAt).toBeInstanceOf(Date);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$12\$/);
  });

  it('refuses an e-mail or username that is already used', async () => {
    await register('bob@example.com', 'bob');

    const sameEmail = await register('BOB@example.com', 'bobby');
    const sameUsername = await register('robert@example.com', 'bob');

    expect(sameEmail.status).toBe(409);
    expect(sameUsername.status).toBe(409);
    expect(await db.getRepository(User).countBy({ username: 'bob' })).toBe(1);
  });

  it('logs in with the right password only', async () => {
    await register('carol@example.com', 'carol');

    const ok = await api()
      .post('/api/auth/login')
      .send({ email: 'carol@example.com', password: 'correct horse' });
    const wrong = await api()
      .post('/api/auth/login')
      .send({ email: 'carol@example.com', password: 'wrong password' });
    const unknown = await api()
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'correct horse' });

    expect(ok.status).toBe(200);
    expect(sessionCookie(ok)).not.toBe('');
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
  });

  it('refuses a blocked account at login and on its open session', async () => {
    const created = await register('dave@example.com', 'dave');
    await db
      .getRepository(User)
      .update({ username: 'dave' }, { status: UserStatus.BLOCKED });

    const login = await api()
      .post('/api/auth/login')
      .send({ email: 'dave@example.com', password: 'correct horse' });
    const me = await api()
      .get('/api/auth/me')
      .set('Cookie', sessionCookie(created));

    expect(login.status).toBe(403);
    expect(me.status).toBe(401);
  });

  it('seeds an admin who can log in, without duplicating the account', async () => {
    await seedAdmin(db, ' Admin@Example.com', 'admin password');
    await seedAdmin(db, 'admin@example.com', 'admin password');

    const login = await api()
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'admin password' });

    expect(login.status).toBe(200);
    expect((login.body as AuthUser).role).toBe('ADMIN');
    expect(
      await db.getRepository(User).countBy({ email: 'admin@example.com' }),
    ).toBe(1);
  });
});
