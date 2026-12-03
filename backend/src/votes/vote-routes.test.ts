import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { voteRouter } from './vote-routes.js';

function setup(user: { id: number; active: boolean } | null = null) {
  const resolveUser = vi.fn().mockResolvedValue(user);
  const findModel = vi.fn().mockResolvedValue({ id: 10 });
  const executeVote = vi.fn().mockResolvedValue('UP');

  const app = express();
  app.use(express.json());
  app.use('/api/models', voteRouter({ resolveUser, findModel, executeVote }));

  return { app, resolveUser, findModel, executeVote };
}

describe('POST /api/models/:slug/vote', () => {
  it('rejects visitors without a session', async () => {
    const { app, executeVote } = setup();

    const response = await request(app)
      .post('/api/models/test-model/vote')
      .send({ direction: 'UP' });

    expect(response.status).toBe(401);
    expect(executeVote).not.toHaveBeenCalled();
  });

  it('rejects inactive users', async () => {
    const { app, executeVote } = setup({ id: 1, active: false });

    const response = await request(app)
      .post('/api/models/test-model/vote')
      .send({ direction: 'UP' });

    expect(response.status).toBe(403);
    expect(executeVote).not.toHaveBeenCalled();
  });

  it('rejects invalid vote directions', async () => {
    const { app, executeVote } = setup({ id: 1, active: true });

    const response = await request(app)
      .post('/api/models/test-model/vote')
      .send({ direction: 'INVALID' });

    expect(response.status).toBe(400);
    expect(executeVote).not.toHaveBeenCalled();
  });

  it('uses the session user ID instead of the request body', async () => {
    const { app, executeVote } = setup({ id: 7, active: true });

    const response = await request(app)
      .post('/api/models/test-model/vote')
      .send({ direction: 'UP', userId: 999 });

    expect(response.status).toBe(200);
    expect(executeVote).toHaveBeenCalledWith(7, 10, 'UP');
  });

  it('returns 404 for an unknown model', async () => {
    const { app, findModel, executeVote } = setup({
      id: 1,
      active: true,
    });

    findModel.mockResolvedValue(null);

    const response = await request(app)
      .post('/api/models/unknown/vote')
      .send({ direction: 'UP' });

    expect(response.status).toBe(404);
    expect(executeVote).not.toHaveBeenCalled();
  });
});
