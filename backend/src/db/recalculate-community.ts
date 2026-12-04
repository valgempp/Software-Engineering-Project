import { createDataSource, readDbConfig } from './data-source.js';
import { recalculateCommunityRankings } from '../ranking/recalculate-community-rankings.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Development only');
}

const db = await createDataSource(readDbConfig()).initialize();

try {
  await db.transaction(async (manager) => {
    await recalculateCommunityRankings(manager);
  });

  console.log('Community rankings recalculated successfully.');
} finally {
  await db.destroy();
}
