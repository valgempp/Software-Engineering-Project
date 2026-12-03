import { Router } from 'express';
import type { DataSource } from 'typeorm';
import { listRankingsController } from './controllers/rankings-controller.js';

export function rankingsRouter(db: DataSource): Router {
  const router = Router();

  router.get('/', listRankingsController(db));

  return router;
}
