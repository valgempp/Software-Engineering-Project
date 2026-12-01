import { Router } from 'express';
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

export function sourcesRouter(repository: Repository<Source>): Router {
  const router = Router();
  router.param('id', (_req, res, next, id: string) => {
    if (!/^[1-9][0-9]*$/.test(id) || Number(id) > 2147483647) {
      res.status(400).json({ error: 'Invalid source ID' });
      return;
    }
    next();
  });

  router.get('/', async (_req, res) => {
    res.json(await repository.find({ order: { id: 'ASC' } }));
  });

  router.get('/:id', async (req, res) => {
    const source = await repository.findOneBy({ id: Number(req.params.id) });
    if (!source) {
      res.status(404).json({ error: 'Source not found' });
      return;
    }
    res.json(source);
  });

  router.post('/', async (req, res) => {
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
  });

  router.put('/:id', async (req, res) => {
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
  });

  router.delete('/:id', async (req, res, next) => {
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
        res.status(409).json({ error: 'Source still has dependent records' });
        return;
      }
      next(error);
    }
  });
  return router;
}
