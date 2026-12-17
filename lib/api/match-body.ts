import { revalidateTag } from "next/cache";

import { readFormBody } from "@/lib/api/form-body";
import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import type { Executor } from "@/lib/db/queries/executor";
import { queryAdminMatches } from "@/lib/db/queries/matches";
import { queryTeams } from "@/lib/db/queries/teams";
import { parseMatchForm } from "@/lib/match-form";
import type { AdminMatch } from "@/lib/types";

export const matchNotFound = () =>
  Response.json({ error: "Pertandingan tidak ditemukan." }, { status: 404 });

export const matchCancelled = () =>
  Response.json(
    { error: "Pertandingan ini dibatalkan, jadi tidak bisa diberi skor." },
    { status: 409 },
  );

/**
 * Isian jadwal; `matchDate` dalam WIB (`2026-12-20T05:45`). Bentrok jam
 * diperiksa terhadap laga lain di musim yang sama.
 */
export const readMatchBody = (
  request: Request,
  db: Executor,
  { seasonId, exceptId }: { seasonId: number; exceptId: number | null },
) =>
  readFormBody(request, {
    fields: [
      "homeTeamId",
      "awayTeamId",
      "matchDate",
      "venue",
      "status",
      "notes",
    ],
    numeric: ["homeTeamId", "awayTeamId"],
    parse: async (values) => {
      const [teams, matches] = await Promise.all([
        queryTeams(db),
        queryAdminMatches(db, seasonId),
      ]);
      return parseMatchForm(
        values,
        teams,
        matches.filter(({ id }) => id !== exceptId),
      );
    },
  });

/** Menyegarkan cache laga, lalu mengembalikan laga yang baru tersimpan. */
export async function matchResponse(
  db: Executor,
  { id, seasonId }: { id: number; seasonId: number },
  status = 200,
): Promise<Response> {
  revalidateTag(MATCHES_TAG, { expire: 0 });
  revalidateTag(STANDINGS_TAG, { expire: 0 });
  const match: AdminMatch | undefined = (
    await queryAdminMatches(db, seasonId)
  ).find((item) => item.id === id);
  return Response.json({ match }, { status });
}
