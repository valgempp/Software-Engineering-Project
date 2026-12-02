import type { RequestHandler } from 'express';
import { z } from 'zod';
import { QueryFailedError, type Repository } from 'typeorm';
import { Source, SourceType } from '../entities/Source.js';

const inputSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    url: z.url({ protocol: /^https?$/ }),
    type: z.enum(SourceType),
  })
  .strict();

export const validateSourceId: RequestHandler = (req, res, next) => {
  const id = req.params.id;

  if (
    typeof id !== 'string' ||
    !/^[1-9][0-9]*$/.test(id) ||
    Number(id) > 2147483647
  ) {
    res.status(400).json({ error: 'Invalid source ID' });
    return;
  }

  next();
};

export function listSourcesController(
  repository: Repository<Source>,
): RequestHandler {
  return async (_req, res, next) => {
    try {
      res.json(await repository.find({ order: { id: 'ASC' } }));
    } catch (error) {
      next(error);
    }
  };
}

export function getSourceController(
  repository: Repository<Source>,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const source = await repository.findOneBy({
        id: Number(req.params.id),
      });

      if (!source) {
        res.status(404).json({ error: 'Source not found' });
        return;
      }

      res.json(source);
    } catch (error) {
      next(error);
    }
  };
}

export function createSourceController(
  repository: Repository<Source>,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const input = inputSchema.safeParse(req.body);

      if (!input.success) {
        res.status(400).json({ error: 'Invalid source fields' });
        return;
      }

      const entity = repository.create({
        ...input.data,
        lastSuccessAt: null,
        lastError: null,
      });

      const source = await repository.save(entity);

      res.location('/api/sources/' + source.id);
      res.status(201).json(source);
    } catch (error) {
      next(error);
    }
  };
}

export function updateSourceController(
  repository: Repository<Source>,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const input = inputSchema.safeParse(req.body);

      if (!input.success) {
        res.status(400).json({ error: 'Invalid source fields' });
        return;
      }

      const id = Number(req.params.id);
      const result = await repository.update(id, input.data);

      if (!result.affected) {
        res.status(404).json({ error: 'Source not found' });
        return;
      }

      res.json(await repository.findOneBy({ id }));
    } catch (error) {
      next(error);
    }
  };
}

export function deleteSourceController(
  repository: Repository<Source>,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const result = await repository.delete(Number(req.params.id));

      if (!result.affected) {
        res.status(404).json({ error: 'Source not found' });
        return;
      }

      res.status(204).end();
    } catch (error) {
      const isForeignKeyError =
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23503';

      if (isForeignKeyError) {
        res.status(409).json({
          error: 'Source still has dependent records',
        });
        return;
      }

      next(error);
    }
  };
}
