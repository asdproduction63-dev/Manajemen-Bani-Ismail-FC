import { connection } from "next/server";

import { withAdmin } from "@/lib/api/admin";
import { readTeamBody, teamResponse } from "@/lib/api/team-body";
import { getDb } from "@/lib/db";
import { insertTeam } from "@/lib/db/mutations/teams";
import { queryTeams } from "@/lib/db/queries/teams";

/** GET /api/admin/tim → semua tim langsung dari database, tanpa cache. */
export async function GET() {
  await connection();
  return withAdmin("GET /api/admin/tim", async () =>
    Response.json({ teams: await queryTeams(getDb()) }),
  );
}

/** POST /api/admin/tim → tambah tim. */
export async function POST(request: Request) {
  return withAdmin("POST /api/admin/tim", async () => {
    const db = getDb();
    const body = await readTeamBody(request, db, null);
    if ("response" in body) return body.response;
    return teamResponse(await insertTeam(db, body.data), 201);
  });
}
