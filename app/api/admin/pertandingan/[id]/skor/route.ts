import { withAdmin } from "@/lib/api/admin";
import { readFormBody } from "@/lib/api/form-body";
import { matchCancelled, matchNotFound } from "@/lib/api/match-body";
import { parseId } from "@/lib/id";
import { saveMatchResult } from "@/lib/league/save-result";
import { validateMatchResult } from "@/lib/match-result";

/**
 * PUT /api/admin/pertandingan/<id>/skor → isi atau koreksi skor
 * (`status`: "live" atau "finished"). Balasannya berisi klasemen terbaru.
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

    const outcome = await saveMatchResult(body.data);
    if (outcome.ok) {
      const { match, standings } = outcome;
      return Response.json({ match, standings });
    }
    return outcome.reason === "not_found"
      ? matchNotFound()
      : matchCancelled();
  });
}
