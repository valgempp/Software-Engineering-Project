import { TypeOrmAdminStore } from './admin/admin-store.js';
import { TypeOrmCommentStore } from './comments/comment-store.js';
import { ImportService } from './imports/import-service.js';
import {
  approvedImporters,
  BENCHMARK_URL,
  NEWS_URL,
} from './imports/providers.js';
import { recalculateBenchmarkRankings } from './ranking/recalculate-rankings.js';
import { scheduleImports } from './imports/scheduler.js';
import { Source, SourceType } from './entities/Source.js';
import { TypeOrmAuthStore } from './auth/auth-store.js';
import { readJwtSecret } from './auth/session-token.js';
import { TypeOrmBenchmarkStore } from './benchmarks/benchmark-store.js';
import { ModelSuggestion } from './entities/ModelSuggestion.js';
import { TypeOrmSuggestionStore } from './suggestions/suggestion-store.js';
import { createApp } from './app.js';
import { CatalogService } from './catalog/catalog-service.js';
import { createDataSource, readDbConfig } from './db/data-source.js';

const port = Number(process.env.API_PORT ?? 3000);
const jwtSecret = readJwtSecret();

const dataSource = await createDataSource(readDbConfig()).initialize();
console.log('Connected to PostgreSQL');

createApp({
  rankingDb: dataSource,
  catalog: new CatalogService(dataSource),
  benchmarks: new TypeOrmBenchmarkStore(dataSource),
  suggestions: new TypeOrmSuggestionStore(
    dataSource.getRepository(ModelSuggestion),
  ),
  comments: new TypeOrmCommentStore(dataSource),
  admin: new TypeOrmAdminStore(dataSource),
  auth: { store: new TypeOrmAuthStore(dataSource), secret: jwtSecret },
}).listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});

if (process.env.ENABLE_EXTERNAL_IMPORTS === 'true') {
  const sources = dataSource.getRepository(Source);
  for (const input of [
    {
      name: 'Hugging Face Open LLM Leaderboard',
      url: BENCHMARK_URL,
      type: SourceType.BENCHMARK,
    },
    { name: 'Hugging Face Blog', url: NEWS_URL, type: SourceType.NEWS },
  ]) {
    if (!(await sources.existsBy({ url: input.url, type: input.type }))) {
      await sources.save(
        sources.create({ ...input, lastSuccessAt: null, lastError: null }),
      );
    }
  }
  scheduleImports(
    new ImportService(dataSource, approvedImporters, () =>
      recalculateBenchmarkRankings(dataSource),
    ),
  );
}
