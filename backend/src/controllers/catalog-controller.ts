import type { RequestHandler } from 'express';
import type {
  CatalogModel,
  ErrorResponse,
  LabDetail,
  LabsResponse,
  ModelDetail,
} from '@aimc/shared';
import type { Catalog } from '../catalog/catalog-service.js';
import { z } from 'zod';

import { SLUG_MAX_LENGTH, SLUG_PATTERN } from '../catalog/slug.js';

const slugSchema = z.string().max(SLUG_MAX_LENGTH).regex(SLUG_PATTERN);

const newModelSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: slugSchema,
  lab: z.string().trim().min(1).max(100),
  releaseDate: z.iso.date().nullable().optional(),
});

const modelUpdateSchema = newModelSchema.omit({ slug: true });

const labFilterSchema = z.string().trim().min(1).max(100).optional();

const labIdSchema = z.coerce.number().int().positive().max(2147483647);
const labInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export function listLabsController(catalog: Catalog): RequestHandler {
  return async (_req, res, next) => {
    try {
      const body: LabsResponse = {
        labs: await catalog.listLabs(),
      };

      res.json(body);
    } catch (error) {
      next(error);
    }
  };
}

export function createLabController(catalog: Catalog): RequestHandler {
  return async (req, res, next) => {
    try {
      const input = labInputSchema.safeParse(req.body);
      if (!input.success) {
        const body: ErrorResponse = {
          error: 'Invalid or missing required fields',
        };
        res.status(400).json(body);
        return;
      }

      if (await catalog.labNameTaken(input.data.name)) {
        const body: ErrorResponse = { error: 'Lab name already exists' };
        res.status(409).json(body);
        return;
      }

      const body: LabDetail = await catalog.createLab(input.data);
      res.status(201).json(body);
    } catch (error) {
      next(error);
    }
  };
}

export function getLabController(catalog: Catalog): RequestHandler {
  return async (req, res, next) => {
    try {
      const id = labIdSchema.safeParse(req.params.id);
      if (!id.success) {
        const body: ErrorResponse = { error: 'Invalid lab id' };
        res.status(400).json(body);
        return;
      }

      const lab = await catalog.findLab(id.data);
      if (!lab) {
        const body: ErrorResponse = { error: 'Lab not found' };
        res.status(404).json(body);
        return;
      }

      const body: LabDetail = lab;
      res.json(body);
    } catch (error) {
      next(error);
    }
  };
}

export function updateLabController(catalog: Catalog): RequestHandler {
  return async (req, res, next) => {
    try {
      const id = labIdSchema.safeParse(req.params.id);
      if (!id.success) {
        const body: ErrorResponse = { error: 'Invalid lab id' };
        res.status(400).json(body);
        return;
      }

      const input = labInputSchema.safeParse(req.body);
      if (!input.success) {
        const body: ErrorResponse = {
          error: 'Invalid or missing required fields',
        };
        res.status(400).json(body);
        return;
      }

      if (!(await catalog.findLab(id.data))) {
        const body: ErrorResponse = { error: 'Lab not found' };
        res.status(404).json(body);
        return;
      }

      if (await catalog.labNameTaken(input.data.name, id.data)) {
        const body: ErrorResponse = { error: 'Lab name already exists' };
        res.status(409).json(body);
        return;
      }

      const body: LabDetail = await catalog.updateLab(id.data, input.data);
      res.json(body);
    } catch (error) {
      next(error);
    }
  };
}

export function deleteLabController(catalog: Catalog): RequestHandler {
  return async (req, res, next) => {
    try {
      const id = labIdSchema.safeParse(req.params.id);
      if (!id.success) {
        const body: ErrorResponse = { error: 'Invalid lab id' };
        res.status(400).json(body);
        return;
      }

      if (!(await catalog.findLab(id.data))) {
        const body: ErrorResponse = { error: 'Lab not found' };
        res.status(404).json(body);
        return;
      }

      if (!(await catalog.deleteLab(id.data))) {
        const body: ErrorResponse = { error: 'Lab still has models' };
        res.status(409).json(body);
        return;
      }

      res.status(204).end();
    } catch (error) {
      next(error);
    }
  };
}

export function listModelsController(catalog: Catalog): RequestHandler {
  return async (req, res, next) => {
    try {
      const lab = labFilterSchema.safeParse(req.query.lab);
      if (!lab.success) {
        const body: ErrorResponse = { error: 'Invalid lab filter' };
        res.status(400).json(body);
        return;
      }

      const body: CatalogModel[] = await catalog.listModels(lab.data);
      res.json(body);
    } catch (error) {
      next(error);
    }
  };
}

export function createModelController(catalog: Catalog): RequestHandler {
  return async (req, res, next) => {
    try {
      const input = newModelSchema.safeParse(req.body);
      if (!input.success) {
        const body: ErrorResponse = {
          error: 'Invalid or missing required fields',
        };
        res.status(400).json(body);
        return;
      }

      if (await catalog.modelExists(input.data.slug)) {
        const body: ErrorResponse = { error: 'Model slug already exists' };
        res.status(409).json(body);
        return;
      }

      const created = await catalog.createModel(input.data);
      if (!created) {
        const body: ErrorResponse = { error: 'Lab not found' };
        res.status(404).json(body);
        return;
      }

      const body: CatalogModel = created;
      res.status(201).json(body);
    } catch (error) {
      next(error);
    }
  };
}

export type ModelVoteLookup = (
  slug: string,
  cookieHeader: string | undefined,
) => Promise<{ voteCount: number; myVote: 'UP' | 'DOWN' | null }>;

export function getModelController(
  catalog: Catalog,
  voteLookup?: ModelVoteLookup,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const slug = slugSchema.safeParse(req.params.slug);
      if (!slug.success) {
        const body: ErrorResponse = { error: 'Invalid model slug' };
        res.status(400).json(body);
        return;
      }

      const model = await catalog.findModel(slug.data);
      if (!model) {
        const body: ErrorResponse = { error: 'Model not found' };
        res.status(404).json(body);
        return;
      }

      if (voteLookup) {
        const votes = await voteLookup(slug.data, req.headers.cookie);
        res.json({ ...model, ...votes });
        return;
      }

      const body: ModelDetail = model;
      res.json(body);
    } catch (error) {
      next(error);
    }
  };
}

export function updateModelController(catalog: Catalog): RequestHandler {
  return async (req, res, next) => {
    try {
      const slug = slugSchema.safeParse(req.params.slug);
      if (!slug.success) {
        const body: ErrorResponse = { error: 'Invalid model slug' };
        res.status(400).json(body);
        return;
      }

      const input = modelUpdateSchema.safeParse(req.body);
      if (!input.success) {
        const body: ErrorResponse = {
          error: 'Invalid or missing required fields',
        };
        res.status(400).json(body);
        return;
      }

      if (!(await catalog.modelExists(slug.data))) {
        const body: ErrorResponse = { error: 'Model not found' };
        res.status(404).json(body);
        return;
      }

      const updated = await catalog.updateModel(slug.data, input.data);
      if (!updated) {
        const body: ErrorResponse = { error: 'Lab not found' };
        res.status(404).json(body);
        return;
      }

      const body: CatalogModel = updated;
      res.json(body);
    } catch (error) {
      next(error);
    }
  };
}

export function deleteModelController(catalog: Catalog): RequestHandler {
  return async (req, res, next) => {
    try {
      const slug = slugSchema.safeParse(req.params.slug);
      if (!slug.success) {
        const body: ErrorResponse = { error: 'Invalid model slug' };
        res.status(400).json(body);
        return;
      }

      if (!(await catalog.modelExists(slug.data))) {
        const body: ErrorResponse = { error: 'Model not found' };
        res.status(404).json(body);
        return;
      }

      if (!(await catalog.deleteModel(slug.data))) {
        const body: ErrorResponse = {
          error: 'Model still has benchmark scores',
        };
        res.status(409).json(body);
        return;
      }

      res.status(204).end();
    } catch (error) {
      next(error);
    }
  };
}
