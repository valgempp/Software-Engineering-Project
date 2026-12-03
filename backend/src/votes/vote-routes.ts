import { Router } from 'express';
import { z } from 'zod';
import type { VoteDirection } from '../ranking/vote-rules.js';

interface SessionUser {
  id: number;
  active: boolean;
}

export interface VoteDependencies {
  resolveUser: (
    cookieHeader: string | undefined,
  ) => Promise<SessionUser | null>;
  findModel: (slug: string) => Promise<{ id: number } | null>;
  executeVote: (
    userId: number,
    modelId: number,
    direction: VoteDirection,
  ) => Promise<VoteDirection | null>;
}

const voteSchema = z.object({
  direction: z.enum(['UP', 'DOWN']),
});

export function voteRouter(dependencies: VoteDependencies): Router {
  const router = Router();

  router.post('/:slug/vote', async (req, res, next) => {
    try {
      const user = await dependencies.resolveUser(req.headers.cookie);

      if (!user) {
        res.status(401).json({ error: 'Not authenticated' });
        return;
      }

      if (!user.active) {
        res.status(403).json({ error: 'Account inactive' });
        return;
      }

      const result = voteSchema.safeParse(req.body);

      if (!result.success) {
        res.status(400).json({ error: 'Invalid vote direction' });
        return;
      }

      const slug = req.params.slug;

      if (typeof slug !== 'string') {
        res.status(400).json({ error: 'Invalid model slug' });
        return;
      }

      const model = await dependencies.findModel(slug);

      if (!model) {
        res.status(404).json({ error: 'Model not found' });
        return;
      }

      const myVote = await dependencies.executeVote(
        user.id,
        model.id,
        result.data.direction,
      );

      res.status(200).json({ myVote });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
