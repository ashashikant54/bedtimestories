import type { Config } from 'drizzle-kit';
import * as dotenv from 'dotenv';
dotenv.config();

const dbPath = (process.env.DB_PATH || './data.db').replace(/\\/g, '/');

export default {
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  dialect: 'turso',
  dbCredentials: {
    url: `file:${dbPath}`,
  },
} satisfies Config;
