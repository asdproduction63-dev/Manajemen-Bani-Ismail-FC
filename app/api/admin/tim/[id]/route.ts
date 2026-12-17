import { withAdmin } from "@/lib/api/admin";
import { readTeamBody, teamNotFound, teamResponse } from "@/lib/api/team-body";
import { getDb } from "@/lib/db";
import { updateTeam } from "@/lib/db/mutations/teams";
import { parseId } from "@/lib/id";

/** PUT /api/admin/tim/<id> → ganti nama, nama singkat, dan warna tim. */
export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/tim/[id]">,
) {
  return withAdmin("PUT /api/admin/tim/[id]", async () => {
    const id = parseId((await params).id);
    if (!id) return teamNotFound();
    const db = getDb();
    const body = await readTeamBody(request, db, id);
    if ("response" in body) return body.response;
    return teamResponse(await updateTeam(db, id, body.data));
  });
}
