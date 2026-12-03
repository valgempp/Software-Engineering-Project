import type { AuthUser } from '@aimc/shared';
import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { errorHandler } from '../errors.js';
import { authRouter } from './auth-routes.js';
import type { AuthStore } from './auth-store.js';
import { signSessionToken } from './session-token.js';

const SECRET = 'test-secret-with-at-least-32-characters';
const alice: AuthUser = {
  id: 1,
  email: 'alice@example.com',
  username: 'alice',
  role: 'USER',
};
const registration = {
  email: '  Alice@Example.com ',
  username: ' alice ',
  password: 'correct horse',
  privacyAccepted: true,
};

function createTestApp() {
  const store = {
    register: vi.fn<AuthStore['register']>().mockResolvedValue(alice),
    authenticate: vi.fn<AuthStore['authenticate']>().mockResolvedValue(alice),
    findActiveUser: vi
      .fn<AuthStore['findActiveUser']>()
      .mockResolvedValue(alice),
  };
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter(store, SECRET));
  app.use(errorHandler);
  return { app, store };
}

function sessionCookie(res: request.Response): string | undefined {
  const cookies = res.headers['set-cookie'] as unknown as string[] | undefined;
  return cookies?.find((cookie) => cookie.startsWith('aimc_session='));
}

describe('POST /api/auth/register', () => {
  it('creates the account, logs the user in and normalizes the input', async () => {
    const { app, store } = createTestApp();

    const res = await request(app)
      .post('/api/auth/register')
      .send(registration);

    expect(res.status).toBe(201);
    expect(res.body).toEqual(alice);
    expect(store.register).toHaveBeenCalledWith({
      email: 'alice@example.com',
      username: 'alice',
      password: 'correct horse',
    });
    const cookie = sessionCookie(res);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Max-Age=604800');
  });

  it.each([
    ['an invalid e-mail', { email: 'alice' }],
    ['an empty username', { username: '  ' }],
    ['a password shorter than 8 characters', { password: 'short' }],
    ['a password longer than 72 bytes', { password: 'é'.repeat(37) }],
    ['the privacy policy not accepted', { privacyAccepted: false }],
  ])('rejects %s without creating an account', async (_case, change) => {
    const { app, store } = createTestApp();

    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...registration, ...change });

    expect(res.status).toBe(400);
    expect((res.body as { error: string }).error).toBe(
      'Invalid registration data',
    );
    expect(store.register).not.toHaveBeenCalled();
    expect(sessionCookie(res)).toBeUndefined();
  });

  it('rejects an e-mail or username already in use with 409', async () => {
    const { app, store } = createTestApp();
    store.register.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/auth/register')
      .send(registration);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Email or username already exists' });
    expect(sessionCookie(res)).toBeUndefined();
  });
});

describe('POST /api/auth/login', () => {
  const credentials = {
    email: ' Alice@Example.com',
    password: 'correct horse',
  };

  it('logs the user in with a session cookie', async () => {
    const { app, store } = createTestApp();

    const res = await request(app).post('/api/auth/login').send(credentials);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(alice);
    expect(store.authenticate).toHaveBeenCalledWith(
      'alice@example.com',
      'correct horse',
    );
    expect(sessionCookie(res)).toContain('HttpOnly');
  });

  it('rejects wrong credentials with 401', async () => {
    const { app, store } = createTestApp();
    store.authenticate.mockResolvedValue('invalid');

    const res = await request(app).post('/api/auth/login').send(credentials);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid email or password' });
    expect(sessionCookie(res)).toBeUndefined();
  });

  it('refuses a blocked account with 403', async () => {
    const { app, store } = createTestApp();
    store.authenticate.mockResolvedValue('blocked');

    const res = await request(app).post('/api/auth/login').send(credentials);

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'Your account is blocked' });
    expect(sessionCookie(res)).toBeUndefined();
  });

  it('rejects missing fields with 400', async () => {
    const { app, store } = createTestApp();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com' });

    expect(res.status).toBe(400);
    expect(store.authenticate).not.toHaveBeenCalled();
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the session cookie', async () => {
    const res = await request(createTestApp().app).post('/api/auth/logout');

    expect(res.status).toBe(204);
    expect(sessionCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the logged-in user', async () => {
    const { app, store } = createTestApp();
    const token = await signSessionToken(alice.id, SECRET);

    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `aimc_session=${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(alice);
    expect(store.findActiveUser).toHaveBeenCalledWith(alice.id);
  });

  it('answers 401 without a session cookie', async () => {
    const res = await request(createTestApp().app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Not authenticated' });
  });

  it('answers 401 for a token signed with another secret', async () => {
    const token = await signSessionToken(
      alice.id,
      'another-secret-with-32-characters!!',
    );

    const res = await request(createTestApp().app)
      .get('/api/auth/me')
      .set('Cookie', `aimc_session=${token}`);

    expect(res.status).toBe(401);
  });

  it('answers 401 and clears the cookie when the account is blocked or deleted', async () => {
    const { app, store } = createTestApp();
    store.findActiveUser.mockResolvedValue(null);
    const token = await signSessionToken(alice.id, SECRET);

    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `aimc_session=${token}`);

    expect(res.status).toBe(401);
    expect(sessionCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
  });
});
