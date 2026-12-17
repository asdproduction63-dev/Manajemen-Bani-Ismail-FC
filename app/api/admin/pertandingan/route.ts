import { connection } from "next/server";

import { withAdmin } from "@/lib/api/admin";
import { matchResponse, readMatchBody } from "@/lib/api/match-body";
import { getDb } from "@/lib/db";
import { insertMatch } from "@/lib/db/mutations/matches";
import { queryAdminMatches } from "@/lib/db/queries/matches";
import { findActiveSeason } from "@/lib/db/queries/seasons";

/** GET /api/admin/pertandingan → semua laga musim aktif beserta catatannya. */
export async function GET() {
  await connection();
  return withAdmin("GET /api/admin/pertandingan", async () => {
    const db = getDb();
    const season = await findActiveSeason(db);
    return Response.json({
      season,
      matches: season ? await queryAdminMatches(db, season.id) : [],
    });
  });
}

/** POST /api/admin/pertandingan → jadwalkan laga di musim aktif. */
export async function POST(request: Request) {
  return withAdmin("POST /api/admin/pertandingan", async ({ userId }) => {
    const db = getDb();
    const season = await findActiveSeason(db);
    if (!season) {
      return Response.json({ error: "Belum ada musim aktif." }, { status: 409 });
    }
    const body = await readMatchBody(request, db, {
      seasonId: season.id,
      exceptId: null,
    });
    if ("response" in body) return body.response;

    const id = await insertMatch(db, body.data, {
      createdBy: userId,
      seasonId: season.id,
    });
    return matchResponse(db, { id, seasonId: season.id }, 201);
  });
}
