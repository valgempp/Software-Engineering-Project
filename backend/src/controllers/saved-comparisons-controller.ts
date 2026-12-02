import type { RequestHandler } from 'express';
import { z } from 'zod';
import type { Repository } from 'typeorm';
import type { Catalog } from '../catalog/catalog-service.js';
import { SLUG_PATTERN } from '../catalog/slug.js';
import { SavedComparison } from '../entities/SavedComparison.js';

const inputSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    models: z
      .array(z.string().max(120).regex(SLUG_PATTERN))
      .min(2)
      .max(10)
      .refine((models) => new Set(models).size === models.length),
  })
  .strict();

export const validateComparisonId: RequestHandler = (req, res, next) => {
  const id = req.params.id;

  if (
    typeof id !== 'string' ||
    !/^[1-9][0-9]*$/.test(id) ||
    !Number.isSafeInteger(Number(id))
  ) {
    res.status(400).json({ error: 'Invalid comparison ID' });
    return;
  }

  next();
};

export function listSavedComparisonsController(
  repository: Repository<SavedComparison>,
): RequestHandler {
  return async (_req, res, next) => {
    try {
      res.json(await repository.find({ order: { id: 'ASC' } }));
    } catch (error) {
      next(error);
    }
  };
}

export function getSavedComparisonController(
  repository: Repository<SavedComparison>,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const comparison = await repository.findOneBy({
        id: Number(req.params.id),
      });

      if (!comparison) {
        res.status(404).json({ error: 'Comparison not found' });
        return;
      }

      res.json(comparison);
    } catch (error) {
      next(error);
    }
  };
}

export function createSavedComparisonController(
  repository: Repository<SavedComparison>,
  catalog: Pick<Catalog, 'findModel'>,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const input = inputSchema.safeParse(req.body);

      if (!input.success) {
        res.status(400).json({
          error: 'Provide a name and 2 to 10 distinct model slugs',
        });
        return;
      }

      const models = await Promise.all(
        input.data.models.map((slug) => catalog.findModel(slug)),
      );

      if (models.includes(null)) {
        res.status(404).json({ error: 'Model not found' });
        return;
      }

      const created = await repository.save(repository.create(input.data));

      res
        .location('/api/saved-comparisons/' + created.id)
        .status(201)
        .json(created);
    } catch (error) {
      next(error);
    }
  };
}

export function updateSavedComparisonController(
  repository: Repository<SavedComparison>,
  catalog: Pick<Catalog, 'findModel'>,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const input = inputSchema.safeParse(req.body);

      if (!input.success) {
        res.status(400).json({
          error: 'Provide a name and 2 to 10 distinct model slugs',
        });
        return;
      }

      const models = await Promise.all(
        input.data.models.map((slug) => catalog.findModel(slug)),
      );

      if (models.includes(null)) {
        res.status(404).json({ error: 'Model not found' });
        return;
      }

      const id = Number(req.params.id);
      const result = await repository.update(id, input.data);

      if (!result.affected) {
        res.status(404).json({ error: 'Comparison not found' });
        return;
      }

      res.json({ id, ...input.data });
    } catch (error) {
      next(error);
    }
  };
}

export function deleteSavedComparisonController(
  repository: Repository<SavedComparison>,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const result = await repository.delete(Number(req.params.id));

      if (!result.affected) {
        res.status(404).json({ error: 'Comparison not found' });
        return;
      }

      res.status(204).end();
    } catch (error) {
      next(error);
    }
  };
}
