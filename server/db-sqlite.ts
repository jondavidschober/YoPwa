import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from "@shared/schema-sqlite";
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import fs from 'fs';
import path from 'path';

// Ensure data directory exists
const dataDir = process.env.NODE_ENV === 'production' ? '/app/data' : './data';
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Database path
const dbPath = process.env.DATABASE_URL?.replace('file:', '') || path.join(dataDir, 'yo.db');

// Create SQLite connection
const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');

// Create Drizzle instance
export const db = drizzle(sqlite, { schema });

// Run migrations if needed
try {
  if (fs.existsSync('./drizzle')) {
    migrate(db, { migrationsFolder: './drizzle' });
    console.log('Database migrations completed');
  }
} catch (error) {
  console.error('Migration error:', error);
}

export { sqlite };