import { cacheLife, cacheTag } from "next/cache";
import { connection, type NextRequest } from "next/server";

import { badRequest, readOptionalInt } from "@/lib/api/params";
import { MATCHES_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryFeaturedMatch } from "@/lib/db/queries/matches";
import { resolveSeason } from "@/lib/db/queries/seasons";

/**
 * GET /api/sorotan            → laga sorotan beranda musim aktif
 * GET /api/sorotan?musim=<id> → musim tertentu
 *
 * `match` berisi laga live, atau laga terjadwal terdekat, atau null.
 */
export async function GET(request: NextRequest) {
  // Jangan dirender saat build: datanya ada di database, bukan di kode.
  await connection();

  const season = readOptionalInt(request.nextUrl.searchParams, "musim", {
    label: "ID angka",
  });
  if ("error" in season) return badRequest(season.error);

  try {
    const data = await getFeatured(season.value);
    if (!data) {
      return Response.json(
        { error: season.value ? "Musim tidak ditemukan." : "Belum ada musim aktif." },
        { status: 404 },
      );
    }
    return Response.json(data);
  } catch (error) {
    console.error("GET /api/sorotan gagal", error);
    return Response.json(
      { error: "Laga sorotan sedang tidak bisa dimuat." },
      { status: 500 },
    );
  }
}

async function getFeatured(seasonId: number | null) {
  "use cache";
  cacheTag(MATCHES_TAG);
  // Laga bisa berganti dari "berikutnya" ke "sedang berlangsung" kapan saja.
  cacheLife("minutes");

  const db = getDb();
  const season = await resolveSeason(db, seasonId);
  if (!season) return null;

  return { season, match: await queryFeaturedMatch(db, { seasonId: season.id }) };
}
