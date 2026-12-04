import { Router } from 'express';
import { z } from 'zod';
import { currentUser } from '../auth/require-auth.js';
import type { Catalog } from '../catalog/catalog-service.js';
import { SLUG_MAX_LENGTH, SLUG_PATTERN } from '../catalog/slug.js';
import type { AdminStore } from './admin-store.js';

const slugSchema = z.string().max(SLUG_MAX_LENGTH).regex(SLUG_PATTERN);

const statusSchema = z
  .object({
    status: z.enum(['ACTIVE', 'BLOCKED']),
  })
  .strict();

const linkAliasSchema = z
  .object({
    modelSlug: slugSchema,
  })
  .strict();

const createModelForAliasSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: slugSchema,
    lab: z.string().trim().min(1).max(100),
    releaseDate: z.iso.date().nullable().optional(),
  })
  .strict();

const createLabSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
  })
  .strict();

function parsePositiveInt(value: unknown): number | null {
  if (typeof value !== 'string' || !/^[1-9][0-9]*$/.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed <= 2147483647 ? parsed : null;
}

export function adminRouter(
  store: AdminStore,
  catalog: Pick<Catalog, 'labNameTaken' | 'createLab'>,
): Router {
  const router = Router();

  router.get('/users', async (_req, res, next) => {
    try {
      res.json(await store.listUsers());
    } catch (error) {
      next(error);
    }
  });

  router.patch('/users/:id/status', async (req, res, next) => {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) {
        res.status(400).json({ error: 'Invalid user ID' });
        return;
      }

      const body = statusSchema.safeParse(req.body);
      if (!body.success) {
        res.status(400).json({ error: 'Status must be ACTIVE or BLOCKED' });
        return;
      }

      if (currentUser(res).id === id && body.data.status === 'BLOCKED') {
        res.status(400).json({ error: 'You cannot block your own account' });
        return;
      }

      const updated = await store.setUserStatus(id, body.data.status);
      if (!updated) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json(updated);
    } catch (error) {
      next(error);
    }
  });

  router.delete('/users/:id', async (req, res, next) => {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) {
        res.status(400).json({ error: 'Invalid user ID' });
        return;
      }

      if (currentUser(res).id === id) {
        res.status(400).json({ error: 'You cannot delete your own account' });
        return;
      }

      const deleted = await store.deleteUser(id);
      if (!deleted) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.get('/comments', async (_req, res, next) => {
    try {
      res.json(await store.listComments());
    } catch (error) {
      next(error);
    }
  });

  router.delete('/comments/:id', async (req, res, next) => {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) {
        res.status(400).json({ error: 'Invalid comment ID' });
        return;
      }

      const deleted = await store.deleteComment(id);
      if (!deleted) {
        res.status(404).json({ error: 'Comment not found' });
        return;
      }

      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.get('/imports', async (_req, res, next) => {
    try {
      res.json(await store.listImportStatuses());
    } catch (error) {
      next(error);
    }
  });

  router.get('/aliases', async (_req, res, next) => {
    try {
      res.json(await store.listAliases());
    } catch (error) {
      next(error);
    }
  });

  router.post('/aliases/:id/link', async (req, res, next) => {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) {
        res.status(400).json({ error: 'Invalid alias ID' });
        return;
      }

      const body = linkAliasSchema.safeParse(req.body);
      if (!body.success) {
        res.status(400).json({ error: 'Invalid model slug' });
        return;
      }

      const result = await store.linkAliasToModel(id, body.data.modelSlug);
      if (result === 'alias_not_found') {
        res.status(404).json({ error: 'Alias not found' });
        return;
      }
      if (result === 'model_not_found') {
        res.status(404).json({ error: 'Model not found' });
        return;
      }

      res.status(200).json({ linked: true });
    } catch (error) {
      next(error);
    }
  });

  router.post('/aliases/:id/create-model', async (req, res, next) => {
    try {
      const id = parsePositiveInt(req.params.id);
      if (id === null) {
        res.status(400).json({ error: 'Invalid alias ID' });
        return;
      }

      const body = createModelForAliasSchema.safeParse(req.body);
      if (!body.success) {
        res.status(400).json({ error: 'Invalid or missing required fields' });
        return;
      }

      const result = await store.createModelForAlias(id, body.data);
      if (result === 'alias_not_found') {
        res.status(404).json({ error: 'Alias not found' });
        return;
      }
      if (result === 'lab_not_found') {
        res.status(404).json({ error: 'Lab not found' });
        return;
      }
      if (result === 'slug_exists') {
        res.status(409).json({ error: 'Model slug already exists' });
        return;
      }

      res.status(201).json({ created: true });
    } catch (error) {
      next(error);
    }
  });

  router.post('/labs', async (req, res, next) => {
    try {
      const body = createLabSchema.safeParse(req.body);
      if (!body.success) {
        res.status(400).json({ error: 'Invalid lab name' });
        return;
      }

      if (await catalog.labNameTaken(body.data.name)) {
        res.status(409).json({ error: 'Lab already exists' });
        return;
      }

      const created = await catalog.createLab(body.data);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
