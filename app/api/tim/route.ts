import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";

import { STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryTeams } from "@/lib/db/queries/teams";

/** GET /api/tim → semua tim urut nama, untuk pilihan filter. */
export async function GET() {
  // Jangan dirender saat build: datanya ada di database, bukan di kode.
  await connection();

  try {
    return Response.json({ teams: await getTeams() });
  } catch (error) {
    console.error("GET /api/tim gagal", error);
    return Response.json(
      { error: "Daftar tim sedang tidak bisa dimuat." },
      { status: 500 },
    );
  }
}

async function getTeams() {
  "use cache";
  // STANDINGS_TAG ikut kedaluwarsa saat data tim berubah.
  cacheTag(STANDINGS_TAG);
  cacheLife("minutes");

  return queryTeams(getDb());
}
