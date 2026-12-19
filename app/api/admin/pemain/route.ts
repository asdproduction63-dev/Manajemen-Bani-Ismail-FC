import { connection } from "next/server";

import { withAdmin } from "@/lib/api/admin";
import { readPlayerBody, playerResponse } from "@/lib/api/player-body";
import { teamNotFound } from "@/lib/api/team-body";
import { getDb } from "@/lib/db";
import { insertPlayer } from "@/lib/db/mutations/players";
import { querySquads } from "@/lib/db/queries/players";
import { parseId } from "@/lib/id";

/** GET /api/admin/pemain → semua pemain semua tim, langsung dari database. */
export async function GET() {
  await connection();
  return withAdmin("GET /api/admin/pemain", async () =>
    Response.json({ players: await querySquads(getDb()) }),
  );
}

/**
 * POST /api/admin/pemain?tim=<id> → tambah pemain ke tim itu.
 * Tanpa `tim` → pemain umum (futsal, mini soccer) yang belum masuk tim liga.
 */
export async function POST(request: Request) {
  return withAdmin("POST /api/admin/pemain", async () => {
    const raw = new URL(request.url).searchParams.get("tim");
    const general = raw === null || raw === "";
    const teamId = general ? null : parseId(raw);
    if (!general && teamId === null) return teamNotFound();
    const db = getDb();
    const body = await readPlayerBody(request, db, teamId, null);
    if ("response" in body) return body.response;
    const outcome = await insertPlayer(db, teamId, body.data);
    return outcome.ok ? playerResponse(outcome, 201) : teamNotFound();
  });
}
