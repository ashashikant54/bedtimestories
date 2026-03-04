import { migrate } from 'drizzle-orm/libsql/migrator';
import { db, libsqlClient } from './index';
import path from 'path';

const migrationsFolder = path.resolve(__dirname, './migrations');

async function runMigrations() {
  await migrate(db, { migrationsFolder });
  console.log('✅ Migrations applied successfully');
  libsqlClient.close();
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
