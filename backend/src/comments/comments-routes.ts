import type { RequestHandler } from 'express';
import { Router } from 'express';
import { z } from 'zod';
import { currentUser } from '../auth/require-auth.js';
import { SLUG_MAX_LENGTH, SLUG_PATTERN } from '../catalog/slug.js';
import type { CommentStore } from './comment-store.js';

const slugSchema = z.string().max(SLUG_MAX_LENGTH).regex(SLUG_PATTERN);

const commentBodySchema = z
  .object({
    content: z.string().trim().min(1).max(1000),
  })
  .strict();

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

function parsePositiveInt(value: unknown): number | null {
  if (typeof value !== 'string' || !/^[1-9][0-9]*$/.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed <= 2147483647 ? parsed : null;
}

export function commentsRouter(
  store: CommentStore,
  authenticated: RequestHandler,
): Router {
  const router = Router();

  router.get('/models/:slug/comments', async (req, res, next) => {
    try {
      const slug = slugSchema.safeParse(req.params.slug);
      if (!slug.success) {
        res.status(400).json({ error: 'Invalid model slug' });
        return;
      }

      let limit = DEFAULT_LIMIT;
      if (req.query.limit !== undefined) {
        const parsedLimit = parsePositiveInt(req.query.limit);
        if (parsedLimit === null || parsedLimit > MAX_LIMIT) {
          res.status(400).json({ error: 'Invalid limit' });
          return;
        }
        limit = parsedLimit;
      }

      let beforeId: number | undefined;
      if (req.query.beforeId !== undefined) {
        const parsedCursor = parsePositiveInt(req.query.beforeId);
        if (parsedCursor === null) {
          res.status(400).json({ error: 'Invalid beforeId' });
          return;
        }
        beforeId = parsedCursor;
      }

      const page = await store.listByModelSlug(slug.data, { limit, beforeId });
      if (!page) {
        res.status(404).json({ error: 'Model not found' });
        return;
      }

      res.status(200).json(page);
    } catch (error) {
      next(error);
    }
  });

  router.post(
    '/models/:slug/comments',
    authenticated,
    async (req, res, next) => {
      try {
        const slug = slugSchema.safeParse(req.params.slug);
        if (!slug.success) {
          res.status(400).json({ error: 'Invalid model slug' });
          return;
        }

        const body = commentBodySchema.safeParse(req.body);
        if (!body.success) {
          res
            .status(400)
            .json({ error: 'Comment must be between 1 and 1000 characters' });
          return;
        }

        const user = currentUser(res);
        const created = await store.create(
          slug.data,
          user.id,
          body.data.content,
        );
        if (!created) {
          res.status(404).json({ error: 'Model not found' });
          return;
        }

        res.status(201).json(created);
      } catch (error) {
        next(error);
      }
    },
  );

  router.delete('/comments/:id', authenticated, async (req, res, next) => {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) {
        res.status(400).json({ error: 'Invalid comment ID' });
        return;
      }

      const ownership = await store.findOwnership(id);
      if (!ownership) {
        res.status(404).json({ error: 'Comment not found' });
        return;
      }

      const user = currentUser(res);
      if (ownership.userId !== user.id && user.role !== 'ADMIN') {
        res
          .status(403)
          .json({ error: 'You can only delete your own comments' });
        return;
      }

      await store.delete(id);
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  return router;
}
