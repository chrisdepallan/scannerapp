import type { Db, SqlParam } from './types';

/**
 * Minimal slice of the `@sqlite.org/sqlite-wasm` oo1 DB surface we use.
 * (Kept local so the app runtime — which uses expo-sqlite — carries no wasm types.)
 */
export interface WasmDB {
  exec(sql: string): void;
  exec(opts: {
    sql: string;
    bind?: SqlParam[];
    rowMode?: 'object';
    resultRows?: Record<string, unknown>[];
  }): void;
  close(): void;
}

/**
 * Adapter over the official SQLite WASM build for unit tests. It's pure JS/WASM (no
 * native toolchain) and — unlike the default sql.js and node:sqlite builds — ships FTS5,
 * so the full offline data core, search included, is verifiable on any machine.
 */
export function sqliteWasmAdapter(db: WasmDB): Db {
  function query<T>(sql: string, params: SqlParam[]): T[] {
    const rows: Record<string, unknown>[] = [];
    db.exec({ sql, bind: params, rowMode: 'object', resultRows: rows });
    return rows as T[];
  }

  return {
    async exec(sql) {
      db.exec(sql);
    },
    async run(sql, params: SqlParam[] = []) {
      db.exec({ sql, bind: params });
    },
    async all<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []) {
      return query<T>(sql, params);
    },
    async get<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []) {
      return query<T>(sql, params)[0] ?? null;
    },
    async transaction<T>(fn: () => Promise<T>): Promise<T> {
      db.exec('BEGIN');
      try {
        const result = await fn();
        db.exec('COMMIT');
        return result;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
  };
}
