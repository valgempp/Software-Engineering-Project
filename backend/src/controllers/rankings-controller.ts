import type { RequestHandler } from 'express';
import type { DataSource } from 'typeorm';
import { LLMModel } from '../entities/index.js';

export function listRankingsController(db: DataSource): RequestHandler {
  return async (req, res, next) => {
    try {
      const type = req.query.type ?? 'benchmark';

      if (type !== 'benchmark' && type !== 'community') {
        res.status(400).json({
          error: 'type must be benchmark or community',
        });
        return;
      }

      const models = await db
        .getRepository(LLMModel)
        .find({ relations: { lab: true } });

      const rows = models.map((model) => ({
        name: model.name,
        slug: model.slug,
        lab: model.lab.name,
        rank: type === 'benchmark' ? model.benchmarkRank : model.communityRank,
        score:
          type === 'benchmark' ? model.benchmarkScore : model.communityScore,
        otherRank:
          type === 'benchmark' ? model.communityRank : model.benchmarkRank,
      }));

      rows.sort(
        (a, b) =>
          (a.rank ?? Infinity) - (b.rank ?? Infinity) ||
          a.name.localeCompare(b.name) ||
          a.slug.localeCompare(b.slug),
      );

      res.json({ models: rows });
    } catch (error) {
      next(error);
    }
  };
}
