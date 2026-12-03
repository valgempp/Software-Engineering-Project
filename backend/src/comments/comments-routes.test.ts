import type { AuthUser } from '@aimc/shared';
import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { errorHandler } from '../errors.js';
import type { CommentItem, CommentStore } from './comment-store.js';
import { commentsRouter } from './comments-routes.js';

const ALICE: AuthUser = {
  id: 1,
  email: 'alice@example.com',
  username: 'alice',
  role: 'USER',
};

const BOB: AuthUser = {
  id: 2,
  email: 'bob@example.com',
  username: 'bob',
  role: 'USER',
};

const ADMIN: AuthUser = {
  id: 99,
  email: 'admin@example.com',
  username: 'admin',
  role: 'ADMIN',
};

function createTestApp(user: AuthUser | null) {
  const knownModels = new Set(['aurora-lumen-2-demo']);
  const items: Array<CommentItem & { modelSlug: string }> = [];
  let nextId = 1;

  const store: CommentStore = {
    listByModelSlug(slug, { limit, beforeId }) {
      if (!knownModels.has(slug)) return Promise.resolve(null);
      const filtered = items
        .filter(
          (item) =>
            item.modelSlug === slug &&
            (beforeId === undefined || item.id < beforeId),
        )
        .sort((a, b) => b.id - a.id);
      const hasMore = filtered.length > limit;
      const page = hasMore ? filtered.slice(0, limit) : filtered;
      const last = page.at(-1);
      return Promise.resolve({
        comments: page.map(({ id, content, createdAt, author }) => ({
          id,
          content,
          createdAt,
          author,
        })),
        hasMore,
        nextCursor: hasMore && last ? last.id : null,
      });
    },
    create(slug, userId, content) {
      if (!knownModels.has(slug)) return Promise.resolve(null);
      const author =
        userId === ALICE.id ? ALICE : userId === BOB.id ? BOB : ADMIN;
      const created = {
        id: nextId++,
        content,
        createdAt: new Date(1_700_000_000_000 + nextId * 1000).toISOString(),
        author: { id: author.id, username: author.username },
        modelSlug: slug,
      };
      items.push(created);
      return Promise.resolve({
        id: created.id,
        content: created.content,
        createdAt: created.createdAt,
        author: created.author,
      });
    },
    findOwnership(id) {
      const found = items.find((item) => item.id === id);
      return Promise.resolve(
        found ? { id: found.id, userId: found.author.id } : null,
      );
    },
    delete(id) {
      const idx = items.findIndex((item) => item.id === id);
      if (idx === -1) return Promise.resolve(false);
      items.splice(idx, 1);
      return Promise.resolve(true);
    },
  };

  let currentActor = user;
  const authMiddleware: RequestHandler = (_req, res, next) => {
    if (!currentActor) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    res.locals.user = currentActor;
    next();
  };

  const app = express();
  app.use(express.json());
  app.use('/api', commentsRouter(store, authMiddleware));
  app.use(errorHandler);

  return {
    app,
    setActor: (nextUser: AuthUser | null) => {
      currentActor = nextUser;
    },
  };
}

describe('Comments API', () => {
  it('lists comments newest first with cursor pagination and no duplicates', async () => {
    const { app } = createTestApp(ALICE);

    for (let i = 1; i <= 22; i++) {
      await request(app)
        .post('/api/models/aurora-lumen-2-demo/comments')
        .send({ content: `Comment #${i}` })
        .expect(201);
    }

    const page1 = await request(app)
      .get('/api/models/aurora-lumen-2-demo/comments')
      .expect(200);
    const body1 = page1.body as {
      comments: CommentItem[];
      hasMore: boolean;
      nextCursor: number | null;
    };
    expect(body1.comments).toHaveLength(20);
    expect(body1.comments[0]?.content).toBe('Comment #22');
    expect(body1.hasMore).toBe(true);
    expect(body1.nextCursor).toBe(3);

    const page2 = await request(app)
      .get(
        `/api/models/aurora-lumen-2-demo/comments?limit=20&beforeId=${body1.nextCursor}`,
      )
      .expect(200);
    const body2 = page2.body as {
      comments: CommentItem[];
      hasMore: boolean;
      nextCursor: number | null;
    };
    expect(body2.comments).toHaveLength(2);
    expect(body2.comments.map((c) => c.content)).toEqual([
      'Comment #2',
      'Comment #1',
    ]);
    expect(body2.hasMore).toBe(false);
    expect(body2.nextCursor).toBeNull();
  });

  it('validates slug, limit, beforeId and unknown models on GET', async () => {
    const { app } = createTestApp(null);

    await request(app).get('/api/models/Bad_Slug!/comments').expect(400);
    await request(app)
      .get('/api/models/aurora-lumen-2-demo/comments?limit=999')
      .expect(400);
    await request(app)
      .get('/api/models/aurora-lumen-2-demo/comments?beforeId=abc')
      .expect(400);
    await request(app).get('/api/models/unknown-model/comments').expect(404);
  });

  it('requires authentication and validates content on POST', async () => {
    const { app, setActor } = createTestApp(null);

    await request(app)
      .post('/api/models/aurora-lumen-2-demo/comments')
      .send({ content: 'Hello' })
      .expect(401);

    setActor(ALICE);
    await request(app)
      .post('/api/models/Bad_Slug!/comments')
      .send({ content: 'Hello' })
      .expect(400);
    await request(app)
      .post('/api/models/aurora-lumen-2-demo/comments')
      .send({ content: '   ' })
      .expect(400);
    await request(app)
      .post('/api/models/aurora-lumen-2-demo/comments')
      .send({ content: 'a'.repeat(1001) })
      .expect(400);
    await request(app)
      .post('/api/models/unknown-model/comments')
      .send({ content: 'Hello' })
      .expect(404);
  });

  it('allows author or admin to delete a comment and forbids other users', async () => {
    const { app, setActor } = createTestApp(ALICE);

    const created = await request(app)
      .post('/api/models/aurora-lumen-2-demo/comments')
      .send({ content: 'Alice comment' })
      .expect(201);
    const id = (created.body as CommentItem).id;

    setActor(BOB);
    await request(app).delete(`/api/comments/${id}`).expect(403);

    setActor(ADMIN);
    await request(app).delete(`/api/comments/${id}`).expect(204);

    await request(app).delete(`/api/comments/${id}`).expect(404);
    await request(app).delete('/api/comments/invalid').expect(400);
  });
});
