import { withAdmin } from "@/lib/api/admin";
import { readFormBody, unprocessable } from "@/lib/api/form-body";
import { matchCancelled, matchNotFound } from "@/lib/api/match-body";
import { getDb } from "@/lib/db";
import { queryMatchById } from "@/lib/db/queries/matches";
import { parseId } from "@/lib/id";
import { saveMatchResult } from "@/lib/league/save-result";
import { parseGoals, type GoalInput } from "@/lib/match-goals";
import { validateMatchResult } from "@/lib/match-result";

/**
 * PUT /api/admin/pertandingan/<id>/skor → isi atau koreksi skor
 * (`status`: "live" atau "finished"). `goals` (boleh tidak dikirim) berisi
 * `{ teamId, scorerId, assistId, isOwnGoal }` per gol dan menggantikan gol yang
 * tercatat. Untuk gol bunuh diri, `teamId` tetap tim yang mendapat gol.
 * Balasannya berisi laga, golnya, dan klasemen terbaru.
 */
export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/pertandingan/[id]/skor">,
) {
  return withAdmin("PUT /api/admin/pertandingan/[id]/skor", async () => {
    const matchId = parseId((await params).id);
    if (!matchId) return matchNotFound();
    const body = await readFormBody(request, {
      fields: ["homeScore", "awayScore", "status"],
      numeric: ["homeScore", "awayScore"],
      parse: (values) => {
        const result = validateMatchResult({ matchId, ...values });
        return result.ok ? { ok: true, data: result.value } : result;
      },
    });
    if ("response" in body) return body.response;

    let goals: GoalInput[] | null = null;
    if (body.body.goals !== undefined) {
      const match = await queryMatchById(getDb(), matchId);
      if (!match) return matchNotFound();
      const parsed = parseGoals(body.body.goals, {
        homeTeamId: match.homeTeam.id,
        awayTeamId: match.awayTeam.id,
        homeScore: body.data.homeScore,
        awayScore: body.data.awayScore,
      });
      if (!parsed.ok) return unprocessable({ goals: parsed.error });
      goals = parsed.goals;
    }

    const outcome = await saveMatchResult(body.data, goals);
    if (outcome.ok) {
      const { match, goals: saved, standings } = outcome;
      return Response.json({ match, goals: saved, standings });
    }
    if (outcome.reason === "invalid_goals")
      return unprocessable({
        goals:
          "Pencetak gol dan assist harus pemain dari tim yang mencetak gol. Gol bunuh diri harus oleh pemain lawan.",
      });
    return outcome.reason === "not_found" ? matchNotFound() : matchCancelled();
  });
}
