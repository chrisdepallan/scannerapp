import type { Db } from './types';

/**
 * Fixed schema from reference.md §4. This is a "get it right, migrate never" table set.
 * Bump SCHEMA_VERSION only if we ever truly must migrate (and add a migration path).
 */
export const SCHEMA_VERSION = 1;

const DDL = `
CREATE TABLE IF NOT EXISTS folders (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  folder_id TEXT REFERENCES folders(id),
  doc_type TEXT NOT NULL DEFAULT 'document',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pages (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  page_index INTEGER NOT NULL,
  original_uri TEXT NOT NULL,
  processed_uri TEXT NOT NULL,
  ocr_text TEXT
);

CREATE TABLE IF NOT EXISTS receipts (
  document_id TEXT PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
  merchant TEXT,
  total_amount REAL,
  currency TEXT DEFAULT 'INR',
  txn_date INTEGER,
  category TEXT
);

CREATE VIRTUAL TABLE IF NOT EXISTS search_index USING fts5(
  document_id UNINDEXED, title, ocr_text
);

CREATE INDEX IF NOT EXISTS idx_pages_document ON pages(document_id, page_index);
CREATE INDEX IF NOT EXISTS idx_documents_folder ON documents(folder_id);
CREATE INDEX IF NOT EXISTS idx_documents_updated ON documents(updated_at DESC);
`;

/**
 * Initialise a database: enable FK enforcement (required for ON DELETE CASCADE) and
 * create the schema. Idempotent — safe to call on every launch.
 */
export async function initSchema(db: Db): Promise<void> {
  await db.exec('PRAGMA journal_mode = WAL;');
  await db.exec('PRAGMA foreign_keys = ON;');
  await db.exec(DDL);
}
