import { Router } from 'express';
import type { Catalog } from './catalog/catalog-service.js';
import { listComparisonsController } from './controllers/comparisons-controller.js';

export function comparisonsRouter(catalog: Pick<Catalog, 'findModel'>): Router {
  const router = Router();

  router.get('/', listComparisonsController(catalog));

  return router;
}
