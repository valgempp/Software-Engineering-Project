import { createDataSource, readDbConfig } from '../data-source.js';
import { seedAdmin } from './seed-admin.js';
import { seedDemoData } from './seed-demo-data.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('The demo seed must not run in production');
}

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

const dataSource = await createDataSource(readDbConfig()).initialize();
try {
  await seedDemoData(dataSource);
  console.log('Demo data seeded.');
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    await seedAdmin(dataSource, ADMIN_EMAIL, ADMIN_PASSWORD);
    console.log(`Admin account ready: ${ADMIN_EMAIL}`);
  }
} finally {
  await dataSource.destroy();
}
