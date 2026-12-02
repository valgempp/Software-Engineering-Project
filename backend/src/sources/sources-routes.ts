import { Router } from 'express';
import type { Repository } from 'typeorm';
import type { Source } from '../entities/Source.js';
import {
  validateSourceId,
  listSourcesController,
  getSourceController,
  createSourceController,
  updateSourceController,
  deleteSourceController,
} from '../controllers/sources-controller.js';

export function sourcesRouter(repository: Repository<Source>): Router {
  const router = Router();

  router.get('/', listSourcesController(repository));
  router.post('/', createSourceController(repository));

  router.get('/:id', validateSourceId, getSourceController(repository));
  router.put('/:id', validateSourceId, updateSourceController(repository));
  router.delete('/:id', validateSourceId, deleteSourceController(repository));

  return router;
}
