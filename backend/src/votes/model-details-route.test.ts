import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import type { Catalog } from '../catalog/catalog-service.js';
import { getModelController } from '../controllers/catalog-controller.js';

function setup(withVotes: boolean) {
  const findModel = vi.fn().mockResolvedValue({
    name: 'Test Model',
    slug: 'test-model',
    releaseDate: null,
    lab: { name: 'Test Lab', logoUrl: null },
    benchmarkScore: null,
    benchmarkRank: null,
    communityScore: null,
    communityRank: null,
    benchmarks: [],
  });

  const voteLookup = vi.fn().mockResolvedValue({
    voteCount: 12,
    myVote: 'UP',
  });

  const app = express();

  app.get(
    '/api/models/:slug',
    getModelController(
      { findModel } as unknown as Catalog,
      withVotes ? voteLookup : undefined,
    ),
  );

  return { app, findModel, voteLookup };
}

describe('model detail voting response', () => {
  it('keeps the existing response when voting is unavailable', async () => {
    const { app, voteLookup } = setup(false);

    const response = await request(app).get('/api/models/test-model');

    expect(response.status).toBe(200);
    expect((response.body as { name: string }).name).toBe('Test Model');
    expect(response.body).not.toHaveProperty('voteCount');
    expect(voteLookup).not.toHaveBeenCalled();
  });

  it('adds voteCount and myVote when voting is enabled', async () => {
    const { app, voteLookup } = setup(true);

    const response = await request(app)
      .get('/api/models/test-model')
      .set('Cookie', 'aimc_session=test');

    expect(response.status).toBe(200);
    expect((response.body as { voteCount: number }).voteCount).toBe(12);
    expect((response.body as { myVote: string | null }).myVote).toBe('UP');

    expect(voteLookup).toHaveBeenCalledWith('test-model', 'aimc_session=test');
  });

  it('does not request votes for an unknown model', async () => {
    const { app, findModel, voteLookup } = setup(true);
    findModel.mockResolvedValue(null);

    const response = await request(app).get('/api/models/unknown');

    expect(response.status).toBe(404);
    expect(voteLookup).not.toHaveBeenCalled();
  });
});
