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
  auth: { store: new TypeOrmAuthStore(dataSource), secret: jwtSecret },
}).listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
