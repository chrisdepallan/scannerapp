import type { SQLiteDatabase } from 'expo-sqlite';
import type { Db, SqlParam } from './types';

/**
 * Adapter over an `expo-sqlite` database for the app runtime. Maps our tiny async `Db`
 * contract onto expo-sqlite's `*Async` methods.
 */
export function expoAdapter(sqlite: SQLiteDatabase): Db {
  return {
    async exec(sql) {
      await sqlite.execAsync(sql);
    },
    async run(sql, params: SqlParam[] = []) {
      await sqlite.runAsync(sql, params);
    },
    async all<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []) {
      return (await sqlite.getAllAsync(sql, params)) as T[];
    },
    async get<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []) {
      return (await sqlite.getFirstAsync(sql, params)) as T | null;
    },
    async transaction<T>(fn: () => Promise<T>): Promise<T> {
      let result!: T;
      await sqlite.withTransactionAsync(async () => {
        result = await fn();
      });
      return result;
    },
  };
}
