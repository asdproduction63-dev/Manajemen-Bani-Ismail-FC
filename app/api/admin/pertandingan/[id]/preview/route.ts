import { connection } from "next/server";

import { withAdmin } from "@/lib/api/admin";
import { unprocessable } from "@/lib/api/form-body";
import { matchCancelled, matchNotFound } from "@/lib/api/match-body";
import { getDb } from "@/lib/db";
import {
  queryAdminMatches,
  queryMatchContext,
} from "@/lib/db/queries/matches";
import { queryTeams } from "@/lib/db/queries/teams";
import { parseId } from "@/lib/id";
import { validateMatchResult } from "@/lib/match-result";
import { previewStandings } from "@/lib/standings-preview";

/**
 * GET /api/admin/pertandingan/<id>/preview?homeScore=2&awayScore=1&status=finished
 * → klasemen bila skor itu disimpan, beserta perubahan peringkat dan poinnya.
 * Tidak menyimpan apa pun.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/api/admin/pertandingan/[id]/preview">,
) {
  await connection();
  return withAdmin("GET /api/admin/pertandingan/[id]/preview", async () => {
    const matchId = parseId((await params).id);
    if (!matchId) return matchNotFound();

    const query = new URL(request.url).searchParams;
    const result = validateMatchResult({
      matchId,
      homeScore: query.get("homeScore"),
      awayScore: query.get("awayScore"),
      status: query.get("status"),
    });
    if (!result.ok) return unprocessable(result.errors);

    const db = getDb();
    const context = await queryMatchContext(db, matchId);
    if (!context) return matchNotFound();
    const [teams, matches] = await Promise.all([
      queryTeams(db),
      queryAdminMatches(db, context.seasonId),
    ]);
    const match = matches.find(({ id }) => id === matchId);
    if (!match) return matchNotFound();
    if (match.status === "cancelled") return matchCancelled();

    return Response.json({
      standings: previewStandings(teams, matches, {
        ...match,
        ...result.value,
      }),
    });
  });
}
