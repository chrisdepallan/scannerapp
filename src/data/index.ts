import * as SQLite from 'expo-sqlite';
import { expoAdapter } from './db/expoAdapter';
import { initSchema } from './db/schema';
import { createRepo, type Repo } from './repo';
import { prefs } from './mmkv';

export * from './types';
export { createRepo, type Repo } from './repo';
export { prefs } from './mmkv';

let repoPromise: Promise<Repo> | null = null;

/**
 * App-runtime repo singleton, backed by expo-sqlite. Opens the DB, runs schema init and
 * the schema-version stamp exactly once. UI should call this (via a hook/provider) rather
 * than opening SQLite itself.
 */
export function getRepo(): Promise<Repo> {
  if (!repoPromise) {
    repoPromise = (async () => {
      const sqlite = await SQLite.openDatabaseAsync('paperkit.db');
      const db = expoAdapter(sqlite);
      await initSchema(db);
      prefs.ensureSchemaVersion();
      return createRepo(db);
    })();
  }
  return repoPromise;
}
