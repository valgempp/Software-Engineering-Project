import { Router } from 'express';
import type { SuggestionStore } from './suggestion-store.js';
import {
  listSuggestionsController,
  getSuggestionController,
  createSuggestionController,
  updateSuggestionController,
  deleteSuggestionController,
} from '../controllers/suggestions-controller.js';

export function suggestionsRouter(store: SuggestionStore): Router {
  const router = Router();

  router.get('/', listSuggestionsController(store));
  router.get('/:id', getSuggestionController(store));
  router.post('/', createSuggestionController(store));
  router.put('/:id', updateSuggestionController(store));
  router.delete('/:id', deleteSuggestionController(store));

  return router;
}
