import type { AuthUser } from '@aimc/shared';
import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import type { AuthStore } from './auth-store.js';
import { currentUser, requireAdmin, requireAuth } from './require-auth.js';
import { signSessionToken } from './session-token.js';

const SECRET = 'test-secret-with-at-least-32-characters';
const user: AuthUser = {
  id: 1,
  email: 'user@example.com',
  username: 'user',
  role: 'USER',
};
const admin: AuthUser = { ...user, id: 2, username: 'admin', role: 'ADMIN' };

function createTestApp(account: AuthUser | null = user) {
  const findActiveUser = vi
    .fn<AuthStore['findActiveUser']>()
    .mockResolvedValue(account);
  const app = express();
  const authenticated = requireAuth({ findActiveUser }, SECRET);
  app.get('/private', authenticated, (_req, res) => {
    res.json(currentUser(res));
  });
  app.get('/admin', authenticated, requireAdmin, (_req, res) => {
    res.status(204).end();
  });
  return { app, findActiveUser };
}

const cookieFor = async (id: number) =>
  `aimc_session=${await signSessionToken(id, SECRET)}`;

function sessionCookie(res: request.Response): string | undefined {
  const cookies = res.headers['set-cookie'] as unknown as string[] | undefined;
  return cookies?.find((cookie) => cookie.startsWith('aimc_session='));
}

describe('requireAuth', () => {
  it('passes the account re-read from the database to the handler', async () => {
    const { app, findActiveUser } = createTestApp();

    const res = await request(app)
      .get('/private')
      .set('Cookie', await cookieFor(1));

    expect(res.status).toBe(200);
    expect(res.body).toEqual(user);
    expect(findActiveUser).toHaveBeenCalledWith(1);
  });

  it('answers 401 without a session cookie', async () => {
    const { app, findActiveUser } = createTestApp();

    const res = await request(app).get('/private');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Not authenticated' });
    expect(findActiveUser).not.toHaveBeenCalled();
  });

  it('answers 401 and clears a forged session cookie', async () => {
    const { app } = createTestApp();

    const res = await request(app)
      .get('/private')
      .set('Cookie', 'aimc_session=forged.token.value');

    expect(res.status).toBe(401);
    expect(sessionCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
  });

  it('answers 401 and clears the cookie once the account is blocked or deleted', async () => {
    const { app } = createTestApp(null);

    const res = await request(app)
      .get('/private')
      .set('Cookie', await cookieFor(1));

    expect(res.status).toBe(401);
    expect(sessionCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
  });
});

describe('requireAdmin', () => {
  it('refuses a user who is not an admin with 403', async () => {
    const { app } = createTestApp();

    const res = await request(app)
      .get('/admin')
      .set('Cookie', await cookieFor(1));

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'Admin access required' });
  });

  it('lets an admin through', async () => {
    const { app } = createTestApp(admin);

    const res = await request(app)
      .get('/admin')
      .set('Cookie', await cookieFor(2));

    expect(res.status).toBe(204);
  });
});
