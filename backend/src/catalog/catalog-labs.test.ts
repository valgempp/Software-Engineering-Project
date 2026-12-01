import type { LabDetail } from '@aimc/shared';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { errorHandler } from '../errors.js';
import { catalogRouter } from './catalog-routes.js';
import type { Catalog } from './catalog-service.js';

const LABS_WITH_MODELS = [1];

function createTestApp() {
  let nextId = 3;
  let labs: LabDetail[] = [
    { id: 1, name: 'OpenAI', logoUrl: null },
    { id: 2, name: 'Anthropic', logoUrl: '/logos/anthropic.png' },
  ];

  const catalog: Catalog = {
    listLabs: () =>
      Promise.resolve(labs.map((lab) => ({ ...lab, models: [] }))),
    findModel: () => Promise.resolve(null),
    listModels: () => Promise.resolve([]),
    modelExists: () => Promise.resolve(false),
    createModel: () => Promise.resolve(null),
    updateModel: () => Promise.resolve(null),
    deleteModel: () => Promise.resolve(false),
    findLab: (id) => Promise.resolve(labs.find((lab) => lab.id === id) ?? null),
    labNameTaken: (name, exceptId) =>
      Promise.resolve(
        labs.some((lab) => lab.name === name && lab.id !== exceptId),
      ),
    createLab: (input) => {
      const lab = { id: nextId++, name: input.name, logoUrl: null };
      labs.push(lab);
      return Promise.resolve(lab);
    },
    updateLab: (id, input) => {
      labs = labs.map((lab) =>
        lab.id === id ? { ...lab, name: input.name } : lab,
      );
      const updated = labs.find((lab) => lab.id === id);
      return updated
        ? Promise.resolve(updated)
        : Promise.reject(new Error('Unknown lab'));
    },
    deleteLab: (id) => {
      if (LABS_WITH_MODELS.includes(id)) {
        return Promise.resolve(false);
      }
      labs = labs.filter((lab) => lab.id !== id);
      return Promise.resolve(true);
    },
  };

  const app = express();
  app.use(express.json());
  app.use('/api', catalogRouter(catalog));
  app.use(errorHandler);
  return app;
}

const INVALID_IDS = ['abc', '0', '-1', '1.5', '2147483648'];

describe('GET /api/labs/:id', () => {
  it('returns the lab', async () => {
    const res = await request(createTestApp()).get('/api/labs/2');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: 2,
      name: 'Anthropic',
      logoUrl: '/logos/anthropic.png',
    });
  });

  it('rejects an unknown lab with 404', async () => {
    const res = await request(createTestApp()).get('/api/labs/99');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Lab not found' });
  });

  it.each(INVALID_IDS)('rejects the id %s with 400', async (id) => {
    const res = await request(createTestApp()).get(`/api/labs/${id}`);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid lab id' });
  });
});

describe('POST /api/labs', () => {
  it('creates a lab without logo and returns it', async () => {
    const app = createTestApp();

    const created = await request(app)
      .post('/api/labs')
      .send({ name: '  Mistral AI  ' });
    const detail = await request(app).get('/api/labs/3');

    expect(created.status).toBe(201);
    expect(created.body).toEqual({ id: 3, name: 'Mistral AI', logoUrl: null });
    expect(detail.body).toEqual(created.body);
  });

  it.each([
    ['a missing name', {}],
    ['a blank name', { name: '   ' }],
    ['a name longer than 100 characters', { name: 'x'.repeat(101) }],
    ['a name that is not a string', { name: 42 }],
  ])('rejects %s with 400', async (_case, body) => {
    const res = await request(createTestApp()).post('/api/labs').send(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid or missing required fields' });
  });

  it('rejects an existing name with 409', async () => {
    const res = await request(createTestApp())
      .post('/api/labs')
      .send({ name: 'OpenAI' });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Lab name already exists' });
  });
});

describe('PUT /api/labs/:id', () => {
  it('renames a lab and keeps its logo', async () => {
    const app = createTestApp();

    const res = await request(app)
      .put('/api/labs/2')
      .send({ name: 'Anthropic PBC' });
    const detail = await request(app).get('/api/labs/2');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: 2,
      name: 'Anthropic PBC',
      logoUrl: '/logos/anthropic.png',
    });
    expect(detail.body).toEqual(res.body);
  });

  it('accepts the current name of the lab', async () => {
    const res = await request(createTestApp())
      .put('/api/labs/2')
      .send({ name: 'Anthropic' });

    expect(res.status).toBe(200);
  });

  it('rejects the name of another lab with 409', async () => {
    const res = await request(createTestApp())
      .put('/api/labs/2')
      .send({ name: 'OpenAI' });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Lab name already exists' });
  });

  it('rejects an unknown lab with 404', async () => {
    const res = await request(createTestApp())
      .put('/api/labs/99')
      .send({ name: 'Ghost Lab' });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Lab not found' });
  });

  it('rejects an invalid name with 400', async () => {
    const res = await request(createTestApp())
      .put('/api/labs/2')
      .send({ name: '' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid or missing required fields' });
  });

  it.each(INVALID_IDS)('rejects the id %s with 400', async (id) => {
    const res = await request(createTestApp())
      .put(`/api/labs/${id}`)
      .send({ name: 'Ghost Lab' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid lab id' });
  });
});

describe('DELETE /api/labs/:id', () => {
  it('deletes a lab without models', async () => {
    const app = createTestApp();

    const res = await request(app).delete('/api/labs/2');
    const detail = await request(app).get('/api/labs/2');

    expect(res.status).toBe(204);
    expect(detail.status).toBe(404);
  });

  it('keeps a lab that still has models with 409', async () => {
    const app = createTestApp();

    const res = await request(app).delete('/api/labs/1');
    const detail = await request(app).get('/api/labs/1');

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'Lab still has models' });
    expect(detail.status).toBe(200);
  });

  it('rejects an unknown lab with 404', async () => {
    const res = await request(createTestApp()).delete('/api/labs/99');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Lab not found' });
  });

  it.each(INVALID_IDS)('rejects the id %s with 400', async (id) => {
    const res = await request(createTestApp()).delete(`/api/labs/${id}`);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid lab id' });
  });
});
