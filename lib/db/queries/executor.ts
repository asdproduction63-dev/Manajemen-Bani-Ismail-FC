import type { SQL } from "drizzle-orm";

/** Cukup untuk driver pg (aplikasi) maupun PGlite (pengujian). */
export type Executor = {
  execute: (query: SQL) => Promise<{ rows: unknown[] }>;
};
