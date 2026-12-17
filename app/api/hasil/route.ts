import { cacheLife, cacheTag } from "next/cache";
import { connection, type NextRequest } from "next/server";

import { badRequest, readOptionalInt } from "@/lib/api/params";
import { MATCHES_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryRecentResults } from "@/lib/db/queries/matches";
import { resolveSeason } from "@/lib/db/queries/seasons";

const DEFAULT_LIMIT = 10;

/**
 * GET /api/hasil                → laga selesai musim aktif (10 terbaru)
 * GET /api/hasil?musim=<id>     → musim tertentu
 * GET /api/hasil?tim=<id>       → hanya laga tim tersebut
 * GET /api/hasil?batas=<1..50>  → jumlah laga
 */
export async function GET(request: NextRequest) {
  // Jangan dirender saat build: datanya ada di database, bukan di kode.
  await connection();

  const params = request.nextUrl.searchParams;
  const season = readOptionalInt(params, "musim", { label: "ID angka" });
  if ("error" in season) return badRequest(season.error);
  const team = readOptionalInt(params, "tim", { label: "ID angka" });
  if ("error" in team) return badRequest(team.error);
  const limit = readOptionalInt(params, "batas", {
    label: "angka",
    min: 1,
    max: 50,
  });
  if ("error" in limit) return badRequest(limit.error);

  try {
    const data = await getRecent(
      season.value,
      team.value,
      limit.value ?? DEFAULT_LIMIT,
    );
    if (!data) {
      return Response.json(
        { error: season.value ? "Musim tidak ditemukan." : "Belum ada musim aktif." },
        { status: 404 },
      );
    }
    return Response.json(data);
  } catch (error) {
    console.error("GET /api/hasil gagal", error);
    return Response.json(
      { error: "Hasil pertandingan sedang tidak bisa dimuat." },
      { status: 500 },
    );
  }
}

async function getRecent(
  seasonId: number | null,
  teamId: number | null,
  limit: number,
) {
  "use cache";
  cacheTag(MATCHES_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await resolveSeason(db, seasonId);
  if (!season) return null;

  const matches = await queryRecentResults(db, {
    seasonId: season.id,
    teamId,
    limit,
  });
  return { season, matches };
}
