import { cacheLife, cacheTag } from "next/cache";
import { connection, type NextRequest } from "next/server";

import { badRequest, readOptionalInt } from "@/lib/api/params";
import { MATCHES_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryUpcomingMatches } from "@/lib/db/queries/matches";
import { resolveSeason } from "@/lib/db/queries/seasons";
import {
  FIXTURE_STATUS_OPTIONS,
  readFixtureStatus,
  statusesFor,
  type FixtureStatusFilter,
} from "@/lib/fixture-filter";

const DEFAULT_LIMIT = 10;

/**
 * GET /api/jadwal                  → laga mendatang musim aktif (10 terdekat)
 * GET /api/jadwal?musim=<id>       → musim tertentu
 * GET /api/jadwal?tim=<id>         → hanya laga tim tersebut
 * GET /api/jadwal?status=<pilihan> → semua (bawaan), live, akan-datang, batal
 * GET /api/jadwal?batas=<1..50>    → jumlah laga
 */
export async function GET(request: NextRequest) {
  // Jangan dirender saat build: datanya ada di database, bukan di kode.
  await connection();

  const params = request.nextUrl.searchParams;
  const season = readOptionalInt(params, "musim", { label: "ID angka" });
  if ("error" in season) return badRequest(season.error);
  const team = readOptionalInt(params, "tim", { label: "ID angka" });
  if ("error" in team) return badRequest(team.error);
  const status = readFixtureStatus(params.get("status"));
  if (!status) {
    const values = FIXTURE_STATUS_OPTIONS.map(({ value }) => value).join(", ");
    return badRequest(`Parameter status harus salah satu dari: ${values}.`);
  }
  const limit = readOptionalInt(params, "batas", {
    label: "angka",
    min: 1,
    max: 50,
  });
  if ("error" in limit) return badRequest(limit.error);

  try {
    const data = await getUpcoming(
      season.value,
      team.value,
      status,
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
    console.error("GET /api/jadwal gagal", error);
    return Response.json(
      { error: "Jadwal sedang tidak bisa dimuat." },
      { status: 500 },
    );
  }
}

async function getUpcoming(
  seasonId: number | null,
  teamId: number | null,
  status: FixtureStatusFilter,
  limit: number,
) {
  "use cache";
  cacheTag(MATCHES_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await resolveSeason(db, seasonId);
  if (!season) return null;

  const matches = await queryUpcomingMatches(db, {
    seasonId: season.id,
    teamId,
    statuses: statusesFor(status),
    limit,
  });
  return { season, matches };
}
