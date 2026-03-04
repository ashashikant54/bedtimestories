import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config();

const dbPath = path.resolve(process.env.DB_PATH || './data.db');
const url = `file:${dbPath.replace(/\\/g, '/')}`;

export const libsqlClient = createClient({ url });
export const db = drizzle(libsqlClient, { schema });
