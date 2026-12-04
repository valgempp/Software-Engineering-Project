import type { AuthUser } from '@aimc/shared';
import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { errorHandler } from '../errors.js';
import { adminRouter } from './admin-routes.js';
import type {
  AdminAliasItem,
  AdminCommentItem,
  AdminImportSourceItem,
  AdminStore,
  AdminUserItem,
} from './admin-store.js';

const ADMIN: AuthUser = {
  id: 1,
  email: 'admin@example.com',
  username: 'admin',
  role: 'ADMIN',
};

function createTestApp(overrides: Partial<AdminStore> = {}) {
  const users: AdminUserItem[] = [
    {
      id: 1,
      email: 'admin@example.com',
      username: 'admin',
      role: 'ADMIN',
      status: 'ACTIVE',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 2,
      email: 'alice@example.com',
      username: 'alice',
      role: 'USER',
      status: 'ACTIVE',
      createdAt: '2026-01-02T00:00:00.000Z',
    },
  ];
  const comments: AdminCommentItem[] = [
    {
      id: 10,
      content: 'Great model',
      createdAt: '2026-01-03T00:00:00.000Z',
      authorUsername: 'alice',
      modelSlug: 'aurora-lumen-2-demo',
      modelName: 'Aurora Lumen 2',
    },
  ];
  const imports: AdminImportSourceItem[] = [
    {
      id: 1,
      name: 'HF Leaderboard',
      url: 'https://example.com/hf',
      type: 'BENCHMARK',
      lastSuccessAt: '2026-01-03T00:00:00.000Z',
      lastError: null,
    },
  ];
  const aliases: AdminAliasItem[] = [
    {
      id: 5,
      sourceId: 1,
      sourceName: 'HF Leaderboard',
      externalName: 'aurora/lumen-2',
      modelId: null,
      modelSlug: null,
      modelName: null,
    },
  ];

  const store: AdminStore = {
    listUsers: () => Promise.resolve([...users]),
    setUserStatus: (id, status) => {
      const user = users.find((u) => u.id === id);
      if (!user) return Promise.resolve(null);
      user.status = status;
      return Promise.resolve({ ...user });
    },
    deleteUser: (id) => {
      const idx = users.findIndex((u) => u.id === id);
      if (idx === -1) return Promise.resolve(false);
      users.splice(idx, 1);
      return Promise.resolve(true);
    },
    listComments: () => Promise.resolve([...comments]),
    deleteComment: (id) => {
      const idx = comments.findIndex((c) => c.id === id);
      if (idx === -1) return Promise.resolve(false);
      comments.splice(idx, 1);
      return Promise.resolve(true);
    },
    listImportStatuses: () => Promise.resolve([...imports]),
    listAliases: () => Promise.resolve([...aliases]),
    linkAliasToModel: (aliasId, modelSlug) => {
      if (aliasId !== 5) return Promise.resolve('alias_not_found');
      if (modelSlug !== 'aurora-lumen-2-demo')
        return Promise.resolve('model_not_found');
      return Promise.resolve('ok');
    },
    createModelForAlias: (aliasId, input) => {
      if (aliasId !== 5) return Promise.resolve('alias_not_found');
      if (input.slug === 'taken-slug') return Promise.resolve('slug_exists');
      if (input.lab === 'Unknown Lab') return Promise.resolve('lab_not_found');
      return Promise.resolve('ok');
    },
    ...overrides,
  };

  const labs = new Set<string>(['Aurora Labs']);
  const catalog = {
    labNameTaken: vi.fn((name: string) => Promise.resolve(labs.has(name))),
    createLab: vi.fn(({ name }: { name: string }) => {
      labs.add(name);
      return Promise.resolve({ id: labs.size, name, logoUrl: null });
    }),
  };

  const app = express();
  app.use(express.json());
  app.use((_req, res, next) => {
    res.locals.user = ADMIN;
    next();
  });
  app.use('/api/admin', adminRouter(store, catalog));
  app.use(errorHandler);
  return app;
}

describe('Admin API', () => {
  it('lists, blocks/unblocks, and deletes users while protecting self', async () => {
    const app = createTestApp();

    const listRes = await request(app).get('/api/admin/users').expect(200);
    expect(listRes.body).toHaveLength(2);

    await request(app)
      .patch('/api/admin/users/bad/status')
      .send({ status: 'BLOCKED' })
      .expect(400);
    await request(app)
      .patch('/api/admin/users/2/status')
      .send({ status: 'INVALID' })
      .expect(400);
    await request(app)
      .patch('/api/admin/users/1/status')
      .send({ status: 'BLOCKED' })
      .expect(400);
    await request(app)
      .patch('/api/admin/users/999/status')
      .send({ status: 'BLOCKED' })
      .expect(404);

    const blocked = await request(app)
      .patch('/api/admin/users/2/status')
      .send({ status: 'BLOCKED' })
      .expect(200);
    expect(blocked.body).toMatchObject({ id: 2, status: 'BLOCKED' });

    await request(app).delete('/api/admin/users/bad').expect(400);
    await request(app).delete('/api/admin/users/1').expect(400);
    await request(app).delete('/api/admin/users/999').expect(404);
    await request(app).delete('/api/admin/users/2').expect(204);
  });

  it('lists and deletes comments for moderation', async () => {
    const app = createTestApp();

    const listRes = await request(app).get('/api/admin/comments').expect(200);
    expect(listRes.body).toHaveLength(1);

    await request(app).delete('/api/admin/comments/bad').expect(400);
    await request(app).delete('/api/admin/comments/999').expect(404);
    await request(app).delete('/api/admin/comments/10').expect(204);
  });

  it('lists import statuses and aliases, and links or creates models for aliases', async () => {
    const app = createTestApp();

    const importsRes = await request(app).get('/api/admin/imports').expect(200);
    expect(importsRes.body).toHaveLength(1);

    const aliasesRes = await request(app).get('/api/admin/aliases').expect(200);
    expect(aliasesRes.body).toHaveLength(1);

    await request(app)
      .post('/api/admin/aliases/bad/link')
      .send({ modelSlug: 'aurora-lumen-2-demo' })
      .expect(400);
    await request(app)
      .post('/api/admin/aliases/5/link')
      .send({ modelSlug: 'Bad_Slug!' })
      .expect(400);
    await request(app)
      .post('/api/admin/aliases/999/link')
      .send({ modelSlug: 'aurora-lumen-2-demo' })
      .expect(404);
    await request(app)
      .post('/api/admin/aliases/5/link')
      .send({ modelSlug: 'missing-model' })
      .expect(404);
    await request(app)
      .post('/api/admin/aliases/5/link')
      .send({ modelSlug: 'aurora-lumen-2-demo' })
      .expect(200);

    await request(app)
      .post('/api/admin/aliases/bad/create-model')
      .send({ name: 'New Model', slug: 'new-model', lab: 'Aurora Labs' })
      .expect(400);
    await request(app)
      .post('/api/admin/aliases/5/create-model')
      .send({ name: '' })
      .expect(400);
    await request(app)
      .post('/api/admin/aliases/999/create-model')
      .send({ name: 'New Model', slug: 'new-model', lab: 'Aurora Labs' })
      .expect(404);
    await request(app)
      .post('/api/admin/aliases/5/create-model')
      .send({ name: 'New Model', slug: 'new-model', lab: 'Unknown Lab' })
      .expect(404);
    await request(app)
      .post('/api/admin/aliases/5/create-model')
      .send({ name: 'New Model', slug: 'taken-slug', lab: 'Aurora Labs' })
      .expect(409);
    await request(app)
      .post('/api/admin/aliases/5/create-model')
      .send({ name: 'New Model', slug: 'new-model', lab: 'Aurora Labs' })
      .expect(201);
  });

  it('creates labs and rejects duplicates or invalid names', async () => {
    const app = createTestApp();

    await request(app)
      .post('/api/admin/labs')
      .send({ name: '   ' })
      .expect(400);
    await request(app)
      .post('/api/admin/labs')
      .send({ name: 'Aurora Labs' })
      .expect(409);
    const created = await request(app)
      .post('/api/admin/labs')
      .send({ name: 'New Lab' })
      .expect(201);
    expect(created.body).toMatchObject({ name: 'New Lab' });
  });
});
