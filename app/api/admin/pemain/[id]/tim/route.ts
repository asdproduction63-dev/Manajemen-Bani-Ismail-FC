import { revalidateTag } from "next/cache";

import { withAdmin } from "@/lib/api/admin";
import { readJsonObject } from "@/lib/api/form-body";
import { playerNotFound } from "@/lib/api/player-body";
import { teamNotFound } from "@/lib/api/team-body";
import { SERIES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { assignTeam } from "@/lib/db/mutations/players";
import { parseId } from "@/lib/id";

/** PUT /api/admin/pemain/<id>/tim → masukkan pemain umum ke tim liga ({ teamId }). */
export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/pemain/[id]/tim">,
) {
  return withAdmin("PUT /api/admin/pemain/[id]/tim", async () => {
    const id = parseId((await params).id);
    if (!id) return playerNotFound();
    const body = await readJsonObject(request);
    if ("response" in body) return body.response;
    const teamId = parseId(String(body.data.teamId ?? ""));
    if (!teamId)
      return Response.json({ error: "Pilih tim liga dulu." }, { status: 422 });
    const outcome = await assignTeam(getDb(), id, teamId);
    if (!outcome.ok) {
      switch (outcome.reason) {
        case "not_found":
          return playerNotFound();
        case "team_not_found":
          return teamNotFound();
        case "has_team":
          return Response.json(
            {
              error:
                "Pemain ini sudah punya tim liga. Pindahkan lewat halaman Transfer.",
            },
            { status: 409 },
          );
        case "squad_full":
          return Response.json(
            {
              error: `Tim itu sudah berisi ${outcome.limit} pemain aktif, batas musim ini.`,
            },
            { status: 409 },
          );
      }
    }
    revalidateTag(STANDINGS_TAG, { expire: 0 });
    revalidateTag(SERIES_TAG, { expire: 0 });
    return Response.json({ ok: true });
  });
}
