import { Router } from 'express';
import type { Repository } from 'typeorm';
import { News } from '../entities/News.js';

export function newsRouter(repository: Repository<News>): Router {
  const router = Router();
  router.get('/', async (_req, res) => {
    const news = await repository.find({
      relations: { source: true },
      order: { publishedAt: 'DESC', id: 'DESC' },
    });
    res.json(
      news.map((item) => ({
        id: item.id,
        title: item.title,
        url: item.url,
        source: item.source.name,
        publishedAt: item.publishedAt.toISOString(),
      })),
    );
  });
  return router;
}
