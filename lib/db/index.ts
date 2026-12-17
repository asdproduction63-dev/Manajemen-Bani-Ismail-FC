import "server-only";

import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "@/lib/db/schema";

function createDb() {
  // Koneksi pooled dari Neon untuk lalu lintas aplikasi. Migrasi memakai
  // DATABASE_URL_UNPOOLED (lihat drizzle.config.ts).
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL belum diisi. Jalankan `neon env pull` untuk mengisi .env.local.",
    );
  }
  const pool = new Pool({ connectionString: url });
  // Di Vercel Fluid compute, koneksi menganggur ditutup sebelum instance dibekukan.
  attachDatabasePool(pool);
  return drizzle({ client: pool, schema });
}

let instance: ReturnType<typeof createDb> | undefined;

/** Dibuat saat pertama dipakai, supaya build tidak gagal tanpa DATABASE_URL. */
export function getDb() {
  instance ??= createDb();
  return instance;
}
