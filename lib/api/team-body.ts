import { revalidateTag } from "next/cache";

import { readFormBody, unprocessable } from "@/lib/api/form-body";
import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import type { TeamOutcome } from "@/lib/db/mutations/teams";
import type { Executor } from "@/lib/db/queries/executor";
import { queryTeams } from "@/lib/db/queries/teams";
import { parseTeamForm } from "@/lib/team-form";

export const teamNotFound = () =>
  Response.json({ error: "Tim tidak ditemukan." }, { status: 404 });

/** Isian tim, termasuk pemeriksaan nama ganda terhadap tim selain `exceptId`. */
export const readTeamBody = (
  request: Request,
  db: Executor,
  exceptId: number | null,
) =>
  readFormBody(request, {
    fields: ["name", "shortName", "color"],
    parse: async (values) =>
      parseTeamForm(
        values,
        (await queryTeams(db)).filter(({ id }) => id !== exceptId),
      ),
  });

export function teamResponse(outcome: TeamOutcome, status = 200): Response {
  if (outcome.ok) {
    // Nama dan warna tim ikut tersimpan di cache klasemen dan daftar laga.
    revalidateTag(STANDINGS_TAG, { expire: 0 });
    revalidateTag(MATCHES_TAG, { expire: 0 });
    return Response.json({ team: outcome.team }, { status });
  }
  return outcome.reason === "duplicate"
    ? unprocessable({ name: "Nama ini sudah dipakai tim lain." })
    : teamNotFound();
}
