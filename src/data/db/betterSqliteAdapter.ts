import type Database from 'better-sqlite3';
import type { Db, SqlParam } from './types';

/**
 * Adapter over a synchronous `better-sqlite3` handle for unit tests. Wraps the sync API
 * in promises so it satisfies the same async `Db` contract the app's expo-sqlite adapter
 * does — the repo can't tell them apart.
 */
export function betterSqliteAdapter(sqlite: Database.Database): Db {
  return {
    async exec(sql) {
      sqlite.exec(sql);
    },
    async run(sql, params: SqlParam[] = []) {
      sqlite.prepare(sql).run(...params);
    },
    async all<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []) {
      return sqlite.prepare(sql).all(...params) as T[];
    },
    async get<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []) {
      return (sqlite.prepare(sql).get(...params) as T | undefined) ?? null;
    },
    async transaction<T>(fn: () => Promise<T>): Promise<T> {
      // better-sqlite3's own transaction() is sync-only; our repo fns are async but the
      // underlying driver is synchronous, so a manual BEGIN/COMMIT is sufficient here.
      sqlite.exec('BEGIN');
      try {
        const result = await fn();
        sqlite.exec('COMMIT');
        return result;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
  };
}
