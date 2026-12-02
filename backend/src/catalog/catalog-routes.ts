import { Router } from 'express';
import type { Catalog } from './catalog-service.js';
import {
  listLabsController,
  createLabController,
  getLabController,
  updateLabController,
  deleteLabController,
  listModelsController,
  createModelController,
  getModelController,
  updateModelController,
  deleteModelController,
} from '../controllers/catalog-controller.js';

export function catalogRouter(catalog: Catalog): Router {
  const router = Router();

  router.get('/labs', listLabsController(catalog));
  router.post('/labs', createLabController(catalog));
  router.get('/labs/:id', getLabController(catalog));
  router.put('/labs/:id', updateLabController(catalog));
  router.delete('/labs/:id', deleteLabController(catalog));

  router.get('/models', listModelsController(catalog));
  router.post('/models', createModelController(catalog));
  router.get('/models/:slug', getModelController(catalog));
  router.put('/models/:slug', updateModelController(catalog));
  router.delete('/models/:slug', deleteModelController(catalog));

  return router;
}
