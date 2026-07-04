/**
 * Minimal async SQLite interface the repository depends on. Concrete adapters wrap
 * `expo-sqlite` (app runtime) and `better-sqlite3` (unit tests). Keeping the surface
 * tiny is deliberate — the repo is the only caller and both engines can satisfy it.
 */
export type SqlParam = string | number | null;

export interface Db {
  /** Run one or more statements with no bound params (schema, pragmas). */
  exec(sql: string): Promise<void>;
  /** Run a single write statement. */
  run(sql: string, params?: SqlParam[]): Promise<void>;
  /** Read many rows. */
  all<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T[]>;
  /** Read a single row (or null). */
  get<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T | null>;
  /** Run a function inside a transaction; rolls back on throw. */
  transaction<T>(fn: () => Promise<T>): Promise<T>;
}
