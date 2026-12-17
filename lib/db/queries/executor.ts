import type { SQL } from "drizzle-orm";

/** Cukup untuk driver pg (aplikasi) maupun PGlite (pengujian). */
export type Executor = {
  execute: (query: SQL) => Promise<{ rows: unknown[] }>;
};

/** Database yang bisa menjalankan beberapa perintah sebagai satu kesatuan. */
export type Database = Executor & {
  transaction: <T>(run: (tx: Executor) => Promise<T>) => Promise<T>;
};
