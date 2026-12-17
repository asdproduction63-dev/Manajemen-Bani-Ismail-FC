import { cacheLife, cacheTag } from "next/cache";
import { connection, type NextRequest } from "next/server";

import { badRequest, readOptionalInt } from "@/lib/api/params";
import { STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { resolveSeason } from "@/lib/db/queries/seasons";
import { queryStandings } from "@/lib/db/queries/standings";

/**
 * GET /api/klasemen            → klasemen musim aktif
 * GET /api/klasemen?musim=<id> → klasemen musim tertentu
 */
export async function GET(request: NextRequest) {
  // Jangan dirender saat build: datanya ada di database, bukan di kode.
  await connection();

  const season = readOptionalInt(request.nextUrl.searchParams, "musim", {
    label: "ID angka",
  });
  if ("error" in season) return badRequest(season.error);

  try {
    const data = await getStandingsResponse(season.value);
    if (!data) {
      return Response.json(
        { error: season.value ? "Musim tidak ditemukan." : "Belum ada musim aktif." },
        { status: 404 },
      );
    }
    return Response.json(data);
  } catch (error) {
    console.error("GET /api/klasemen gagal", error);
    return Response.json(
      { error: "Klasemen sedang tidak bisa dimuat." },
      { status: 500 },
    );
  }
}

async function getStandingsResponse(seasonId: number | null) {
  "use cache";
  cacheTag(STANDINGS_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await resolveSeason(db, seasonId);
  if (!season) return null;

  return { season, standings: await queryStandings(db, season.id) };
}
