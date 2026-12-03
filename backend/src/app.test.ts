import type { AuthUser, ModelDetail } from '@aimc/shared';
import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from './app.js';
import { signSessionToken } from './auth/session-token.js';
import type { Catalog } from './catalog/catalog-service.js';
import { errorHandler } from './errors.js';

const SECRET = 'test-secret-with-at-least-32-characters';
const accounts: Record<number, AuthUser> = {
  1: { id: 1, email: 'user@example.com', username: 'user', role: 'USER' },
  2: { id: 2, email: 'admin@example.com', username: 'admin', role: 'ADMIN' },
};
const auth = {
  secret: SECRET,
  store: {
    register: () => Promise.resolve(null),
    authenticate: () => Promise.resolve('invalid' as const),
    findActiveUser: (id: number) => Promise.resolve(accounts[id] ?? null),
  },
};

const model: ModelDetail = {
  name: 'Test Model',
  slug: 'test-model',
  releaseDate: null,
  lab: { name: 'Test Lab', logoUrl: null },
  benchmarkScore: null,
  benchmarkRank: null,
  communityScore: null,
  communityRank: null,
  benchmarks: [],
};

function stubCatalog(overrides: Partial<Catalog> = {}): Catalog {
  return {
    listLabs: () => Promise.resolve([]),
    findModel: () => Promise.resolve(null),
    listModels: () => Promise.resolve([]),
    modelExists: () => Promise.resolve(false),
    createModel: () => Promise.resolve(null),
    updateModel: () => Promise.resolve(null),
    deleteModel: () => Promise.resolve(false),
    findLab: () => Promise.resolve(null),
    labNameTaken: () => Promise.resolve(false),
    createLab: (input) => Promise.resolve({ id: 1, ...input, logoUrl: null }),
    updateLab: (id, input) => Promise.resolve({ id, ...input, logoUrl: null }),
    deleteLab: () => Promise.resolve(false),
    ...overrides,
  };
}

describe('write access', () => {
  type Method = 'post' | 'put' | 'delete';
  const adminRoutes: [Method, string][] = [
    ['post', '/api/labs'],
    ['put', '/api/labs/1'],
    ['delete', '/api/labs/1'],
    ['post', '/api/models'],
    ['put', '/api/models/test-model'],
    ['delete', '/api/models/test-model'],
    ['post', '/api/benchmarks'],
    ['put', '/api/benchmarks/1-1'],
    ['delete', '/api/benchmarks/1-1'],
    ['post', '/api/sources'],
    ['put', '/api/sources/1'],
    ['delete', '/api/sources/1'],
  ];
  const userRoutes: [Method, string][] = [
    ['post', '/api/saved-comparisons'],
    ['put', '/api/saved-comparisons/1'],
    ['delete', '/api/saved-comparisons/1'],
    ['post', '/api/model-suggestions'],
    ['put', '/api/model-suggestions/1'],
    ['delete', '/api/model-suggestions/1'],
  ];

  async function send(method: Method, path: string, userId?: number) {
    const req = request(createApp({ auth, catalog: stubCatalog() }))[method](
      path,
    );
    if (userId !== undefined) {
      req.set(
        'Cookie',
        `aimc_session=${await signSessionToken(userId, SECRET)}`,
      );
    }
    return req.send({});
  }

  it.each([...adminRoutes, ...userRoutes])(
    'refuses %s %s to visitors',
    async (method, path) => {
      const res = await send(method, path);

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: 'Not authenticated' });
    },
  );

  it.each(adminRoutes)(
    'refuses %s %s to users who are not admins',
    async (method, path) => {
      const res = await send(method, path, 1);

      expect(res.status).toBe(403);
      expect(res.body).toEqual({ error: 'Admin access required' });
    },
  );

  it.each(adminRoutes)('lets admins %s %s', async (method, path) => {
    const res = await send(method, path, 2);

    expect([401, 403]).not.toContain(res.status);
  });

  it.each(userRoutes)('lets logged-in users %s %s', async (method, path) => {
    const res = await send(method, path, 1);

    expect([401, 403]).not.toContain(res.status);
  });

  it('refuses a session whose account was blocked or deleted', async () => {
    const res = await send('post', '/api/model-suggestions', 99);

    expect(res.status).toBe(401);
  });

  it.each(['/api/labs', '/api/models', '/api/models/test-model'])(
    'keeps GET %s public',
    async (path) => {
      const res = await request(
        createApp({
          auth,
          catalog: stubCatalog({ findModel: () => Promise.resolve(model) }),
        }),
      ).get(path);

      expect(res.status).toBe(200);
    },
  );
});

describe('GET /api/health', () => {
  it('returns 200 with status ok', async () => {
    const res = await request(createApp({ auth, catalog: stubCatalog() })).get(
      '/api/health',
    );

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('catalogue routes', () => {
  it('wraps the labs in a labs field', async () => {
    const labs = [{ id: 1, name: 'Test Lab', logoUrl: null, models: [] }];
    const app = createApp({
      auth,
      catalog: stubCatalog({ listLabs: () => Promise.resolve(labs) }),
    });

    const res = await request(app).get('/api/labs');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ labs });
  });

  it('returns the model when the slug exists', async () => {
    const findModel = vi.fn(() => Promise.resolve(model));
    const app = createApp({ auth, catalog: stubCatalog({ findModel }) });

    const res = await request(app).get('/api/models/test-model');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(model);
    expect(findModel).toHaveBeenCalledWith('test-model');
  });

  it('returns 404 when the slug is unknown', async () => {
    const res = await request(createApp({ auth, catalog: stubCatalog() })).get(
      '/api/models/unknown-model',
    );

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Model not found' });
  });

  it.each(['Upper-Case', 'double--dash', 'trailing-', 'a'.repeat(121)])(
    'returns 400 without querying the catalogue for the slug %s',
    async (slug) => {
      const findModel = vi.fn(() => Promise.resolve(model));
      const app = createApp({ auth, catalog: stubCatalog({ findModel }) });

      const res = await request(app).get(`/api/models/${slug}`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Invalid model slug' });
      expect(findModel).not.toHaveBeenCalled();
    },
  );

  it('returns 500 when the catalogue fails', async () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    const app = createApp({
      auth,
      catalog: stubCatalog({
        listLabs: () => Promise.reject(new Error('database down')),
      }),
    });

    const res = await request(app).get('/api/labs');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    consoleError.mockRestore();
  });
  it('returns 200 for benchmarks when the store is configured', async () => {
    const entry = {
      id: '1-1',
      modelSlug: 'test-model',
      benchmarkName: 'Demo Reasoning Set',
      score: 75,
      unit: '%',
      source: 'Demo dataset (fictional)',
    };
    const app = createApp({
      auth,
      catalog: stubCatalog(),
      benchmarks: {
        list: () => Promise.resolve([entry]),
        findById: () => Promise.resolve(entry),
        modelExists: () => Promise.resolve(true),
        create: () => Promise.resolve(entry),
        update: () => Promise.resolve(entry),
        delete: () => Promise.resolve(true),
      },
    });

    const res = await request(app).get('/api/benchmarks');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([entry]);
  });
});

describe('error handling', () => {
  it('returns a JSON 404 for an unknown API route', async () => {
    const res = await request(createApp({ auth, catalog: stubCatalog() })).get(
      '/api/unknown',
    );

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found' });
  });

  it('returns 400 for a malformed JSON body', async () => {
    const res = await request(createApp({ auth, catalog: stubCatalog() }))
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid request' });
  });

  it('hides the details of an unexpected error behind a 500', async () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    const app = express();
    app.get('/boom', () => {
      throw new Error('secret detail');
    });
    app.use(errorHandler);

    const res = await request(app).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
    expect(consoleError).toHaveBeenCalledOnce();
    consoleError.mockRestore();
  });
});

describe('OpenAPI documentation', () => {
  it('serves the OpenAPI specification as JSON', async () => {
    const res = await request(createApp({ auth, catalog: stubCatalog() })).get(
      '/api/openapi.json',
    );

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('openapi');
    expect(res.body).toHaveProperty('paths');
  });
});
