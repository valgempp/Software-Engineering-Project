import { Router } from 'express';
import type { Repository } from 'typeorm';
import type { Catalog } from './catalog/catalog-service.js';
import type { SavedComparison } from './entities/SavedComparison.js';
import {
  validateComparisonId,
  listSavedComparisonsController,
  getSavedComparisonController,
  createSavedComparisonController,
  updateSavedComparisonController,
  deleteSavedComparisonController,
} from './controllers/saved-comparisons-controller.js';

export function savedComparisonsRouter(
  repository: Repository<SavedComparison>,
  catalog: Pick<Catalog, 'findModel'>,
): Router {
  const router = Router();

  router.get('/', listSavedComparisonsController(repository));
  router.post('/', createSavedComparisonController(repository, catalog));

  router.get(
    '/:id',
    validateComparisonId,
    getSavedComparisonController(repository),
  );

  router.put(
    '/:id',
    validateComparisonId,
    updateSavedComparisonController(repository, catalog),
  );

  router.delete(
    '/:id',
    validateComparisonId,
    deleteSavedComparisonController(repository),
  );

  return router;
}
