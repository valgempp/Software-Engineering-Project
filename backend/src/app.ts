import { adminRouter } from './admin/admin-routes.js';
import type { AdminStore } from './admin/admin-store.js';
import { commentsRouter } from './comments/comments-routes.js';
import type { CommentStore } from './comments/comment-store.js';
import { newsRouter } from './imports/news-routes.js';
import { News } from './entities/News.js';
import { authRouter } from './auth/auth-routes.js';
import { createVoteSessionResolver } from './votes/vote-session.js';
import { createVoteDependencies } from './votes/vote-dependencies.js';
import { createModelVoteLookup } from './votes/model-vote-lookup.js';
import { voteRouter } from './votes/vote-routes.js';
import type { AuthStore } from './auth/auth-store.js';
import { requireAdmin, requireAuth } from './auth/require-auth.js';
import { sourcesRouter } from './sources/sources-routes.js';
import { Source } from './entities/Source.js';
import { benchmarksRouter } from './benchmarks/benchmarks-routes.js';
import type { BenchmarkStore } from './benchmarks/benchmark-store.js';
import { savedComparisonsRouter } from './saved-comparisons.js';
import { SavedComparison } from './entities/SavedComparison.js';
import { comparisonsRouter } from './comparisons.js';
import type { DataSource } from 'typeorm';
import { rankingsRouter } from './rankings.js';
import type { SuggestionStore } from './suggestions/suggestion-store.js';
import swaggerUi from 'swagger-ui-express';
import { readFileSync } from 'node:fs';

const openApiDocument = JSON.parse(
  readFileSync(new URL('../openapi.json', import.meta.url), 'utf8'),
) as object;
import express from 'express';
import { suggestionsRouter } from './suggestions/suggestions-routes.js';
import type { HealthResponse } from '@aimc/shared';
import { catalogRouter } from './catalog/catalog-routes.js';
import type { Catalog } from './catalog/catalog-service.js';
import { errorHandler, notFoundHandler } from './errors.js';

export interface AppDependencies {
  catalog: Catalog;
  benchmarks?: BenchmarkStore;
  rankingDb?: DataSource;
  suggestions?: SuggestionStore;
  comments?: CommentStore;
  admin?: AdminStore;
  auth: { store: AuthStore; secret: string };
}

// Reads stay public: only these write routes are guarded, before their routers.
const ADMIN_WRITES = [
  '/api/labs',
  '/api/models',
  '/api/benchmarks',
  '/api/sources',
];
const USER_WRITES = ['/api/saved-comparisons', '/api/model-suggestions'];

export function createApp({
  catalog,
  benchmarks,
  suggestions,
  comments,
  admin,
  rankingDb,
  auth,
}: AppDependencies): express.Express {
  const app = express();

  app.use(express.json());
  app.use('/api/auth', authRouter(auth.store, auth.secret));

  const authenticated = requireAuth(auth.store, auth.secret);
  const guard = (paths: string[], ...guards: express.RequestHandler[]) => {
    for (const path of paths) {
      app.post(path, ...guards);
      app.put(`${path}/:key`, ...guards);
      app.delete(`${path}/:key`, ...guards);
    }
  };
  guard(ADMIN_WRITES, authenticated, requireAdmin);
  guard(USER_WRITES, authenticated);

  if (rankingDb)
    app.use(
      '/api/saved-comparisons',
      savedComparisonsRouter(rankingDb.getRepository(SavedComparison), catalog),
    );
  app.use('/api/comparisons', comparisonsRouter(catalog));

  // Only says that the API process answers: the database is not checked here.
  app.get('/api/health', (_req, res) => {
    const body: HealthResponse = { status: 'ok' };
    res.json(body);
  });

  if (rankingDb) {
    app.use('/api/sources', sourcesRouter(rankingDb.getRepository(Source)));
    app.use('/api/news', newsRouter(rankingDb.getRepository(News)));
    app.use('/api/rankings', rankingsRouter(rankingDb));
  }
  const resolveVoteUser =
    rankingDb && auth
      ? createVoteSessionResolver(auth.store, auth.secret)
      : undefined;

  if (rankingDb && resolveVoteUser) {
    app.use(
      '/api/models',
      voteRouter(createVoteDependencies(rankingDb, resolveVoteUser)),
    );
  }

  app.use(
    '/api',
    catalogRouter(
      catalog,
      rankingDb && resolveVoteUser
        ? createModelVoteLookup(rankingDb, resolveVoteUser)
        : undefined,
    ),
  );
  if (comments) {
    app.use('/api', commentsRouter(comments, authenticated));
  }

  if (admin) {
    app.use(
      '/api/admin',
      authenticated,
      requireAdmin,
      adminRouter(admin, catalog),
    );
  }

  if (benchmarks) {
    app.use('/api/benchmarks', benchmarksRouter(benchmarks));
  }
  if (suggestions) {
    app.use('/api/model-suggestions', suggestionsRouter(suggestions));
  }

  app.get('/api/openapi.json', (_req, res) => {
    res.json(openApiDocument);
  });

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
