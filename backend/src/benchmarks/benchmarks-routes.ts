import { Router } from 'express';
import type { BenchmarkStore } from './benchmark-store.js';
import {
  listBenchmarksController,
  getBenchmarkController,
  createBenchmarkController,
  updateBenchmarkController,
  deleteBenchmarkController,
} from '../controllers/benchmarks-controller.js';

export function benchmarksRouter(store: BenchmarkStore): Router {
  const router = Router();

  router.get('/', listBenchmarksController(store));
  router.get('/:id', getBenchmarkController(store));
  router.post('/', createBenchmarkController(store));
  router.put('/:id', updateBenchmarkController(store));
  router.delete('/:id', deleteBenchmarkController(store));

  return router;
}
