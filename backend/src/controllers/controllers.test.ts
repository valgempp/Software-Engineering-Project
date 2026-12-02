import type { ModelDetail } from '@aimc/shared';
import type { Request, RequestHandler, Response } from 'express';
import { QueryFailedError, type DataSource, type Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { Catalog } from '../catalog/catalog-service.js';
import type { SavedComparison } from '../entities/SavedComparison.js';
import type { Source } from '../entities/Source.js';
import type { SuggestionStore } from '../suggestions/suggestion-store.js';
import { listComparisonsController } from './comparisons-controller.js';
import { listRankingsController } from './rankings-controller.js';
import {
  listSavedComparisonsController,
  updateSavedComparisonController,
  validateComparisonId,
} from './saved-comparisons-controller.js';
import {
  deleteSourceController,
  listSourcesController,
  updateSourceController,
} from './sources-controller.js';
import {
  deleteSuggestionController,
  getSuggestionController,
  listSuggestionsController,
  updateSuggestionController,
} from './suggestions-controller.js';

// Calls a controller without Express: a minimal response records what the controller sends,
// and a rejected promise goes to `next` as Express 5 does, so the test does not depend on try/catch.
async function run(handler: RequestHandler, req: Partial<Request> = {}) {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
    end() {
      return this;
    },
  };
  const next = vi.fn<(error?: unknown) => void>();
  try {
    await handler(
      { params: {}, query: {}, ...req } as Request,
      res as unknown as Response,
      next,
    );
  } catch (error) {
    next(error);
  }
  return { res, next };
}

const failure = new Error('database unavailable');
const reject = () => Promise.reject(failure);

describe('controllers forward unexpected errors to the error handler', () => {
  it.each<[string, RequestHandler, Partial<Request>?]>([
    [
      'sources list',
      listSourcesController({ find: reject } as unknown as Repository<Source>),
    ],
    [
      'saved comparisons list',
      listSavedComparisonsController({
        find: reject,
      } as unknown as Repository<SavedComparison>),
    ],
    [
      'suggestions list',
      listSuggestionsController({ list: reject } as unknown as SuggestionStore),
    ],
    [
      'rankings',
      listRankingsController({
        getRepository: () => ({ find: reject }),
      } as unknown as DataSource),
    ],
    [
      'live comparison',
      listComparisonsController({ findModel: reject }),
      { query: { models: 'aurora-atlas-demo,borealis-drift-demo' } },
    ],
  ])('%s', async (_name, handler, req) => {
    const { res, next } = await run(handler, req);

    expect(next).toHaveBeenCalledWith(failure);
    expect(res.body).toBeUndefined();
  });
});

describe('sources controllers', () => {
  const validSource = {
    name: 'Demo source',
    url: 'https://example.com',
    type: 'BENCHMARK',
  };

  it('rejects invalid fields on update without writing', async () => {
    const update = vi.fn();
    const { res } = await run(
      updateSourceController({ update } as unknown as Repository<Source>),
      {
        params: { id: '1' },
        body: { ...validSource, url: 'ftp://example.com' },
      },
    );

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid source fields' });
    expect(update).not.toHaveBeenCalled();
  });

  it('answers 404 when updating an unknown source', async () => {
    const { res } = await run(
      updateSourceController({
        update: () => Promise.resolve({ affected: 0 }),
      } as unknown as Repository<Source>),
      { params: { id: '99' }, body: validSource },
    );

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ error: 'Source not found' });
  });

  it('answers 409 when scores still reference the source', async () => {
    const foreignKeyViolation = new QueryFailedError(
      'DELETE',
      [],
      Object.assign(new Error('foreign key'), { code: '23503' }),
    );
    const { res, next } = await run(
      deleteSourceController({
        delete: () => Promise.reject(foreignKeyViolation),
      } as unknown as Repository<Source>),
      { params: { id: '1' } },
    );

    expect(res.statusCode).toBe(409);
    expect(res.body).toEqual({ error: 'Source still has dependent records' });
    expect(next).not.toHaveBeenCalled();
  });

  it('forwards other database errors on delete', async () => {
    const uniqueViolation = new QueryFailedError(
      'DELETE',
      [],
      Object.assign(new Error('unique'), { code: '23505' }),
    );
    const { res, next } = await run(
      deleteSourceController({
        delete: () => Promise.reject(uniqueViolation),
      } as unknown as Repository<Source>),
      { params: { id: '1' } },
    );

    expect(next).toHaveBeenCalledWith(uniqueViolation);
    expect(res.body).toBeUndefined();
  });
});

describe('suggestions controllers', () => {
  const store = {
    findById: vi.fn(),
    update: vi.fn(() => Promise.resolve(null)),
    delete: vi.fn(),
  };
  const suggestions = store as unknown as SuggestionStore;

  it.each([
    ['get', getSuggestionController(suggestions)],
    ['update', updateSuggestionController(suggestions)],
    ['delete', deleteSuggestionController(suggestions)],
  ])(
    '%s rejects ids that are not safe positive integers',
    async (_name, handler) => {
      for (const id of ['0', 'abc', '9007199254740993']) {
        const { res } = await run(handler, {
          params: { id },
          body: { name: 'X', provider: 'Y' },
        });

        expect(res.statusCode).toBe(400);
        expect(res.body).toEqual({ error: 'Invalid ID' });
      }
      expect(store.findById).not.toHaveBeenCalled();
      expect(store.update).not.toHaveBeenCalled();
      expect(store.delete).not.toHaveBeenCalled();
    },
  );

  it('rejects invalid fields on update', async () => {
    const { res } = await run(updateSuggestionController(suggestions), {
      params: { id: '1' },
      body: { name: '', provider: 'Y' },
    });

    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid or missing required fields' });
  });

  it('answers 404 when updating an unknown suggestion', async () => {
    const { res } = await run(updateSuggestionController(suggestions), {
      params: { id: '99' },
      body: { name: 'X', provider: 'Y' },
    });

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ error: 'Suggestion not found' });
  });
});

describe('saved comparisons controllers', () => {
  const comparison = {
    name: 'Demo',
    models: ['aurora-atlas-demo', 'borealis-drift-demo'],
  };
  const knownModels: Pick<Catalog, 'findModel'> = {
    findModel: () => Promise.resolve({} as ModelDetail),
  };

  it('rejects duplicated models on update without reading the catalogue', async () => {
    const findModel = vi.fn();
    const { res } = await run(
      updateSavedComparisonController({} as Repository<SavedComparison>, {
        findModel,
      }),
      {
        params: { id: '1' },
        body: {
          name: 'Demo',
          models: ['aurora-atlas-demo', 'aurora-atlas-demo'],
        },
      },
    );

    expect(res.statusCode).toBe(400);
    expect(findModel).not.toHaveBeenCalled();
  });

  it('answers 404 without writing when a model is unknown', async () => {
    const update = vi.fn();
    const { res } = await run(
      updateSavedComparisonController(
        { update } as unknown as Repository<SavedComparison>,
        { findModel: () => Promise.resolve(null) },
      ),
      { params: { id: '1' }, body: comparison },
    );

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ error: 'Model not found' });
    expect(update).not.toHaveBeenCalled();
  });

  it('answers 404 when updating an unknown comparison', async () => {
    const { res } = await run(
      updateSavedComparisonController(
        {
          update: () => Promise.resolve({ affected: 0 }),
        } as unknown as Repository<SavedComparison>,
        knownModels,
      ),
      { params: { id: '99' }, body: comparison },
    );

    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ error: 'Comparison not found' });
  });

  it('accepts only safe positive integer ids', async () => {
    const unsafe = await run(validateComparisonId, {
      params: { id: '9007199254740993' },
    });
    const valid = await run(validateComparisonId, { params: { id: '12' } });

    expect(unsafe.res.statusCode).toBe(400);
    expect(unsafe.next).not.toHaveBeenCalled();
    expect(valid.next).toHaveBeenCalledWith();
  });
});
