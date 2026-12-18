import { revalidateTag } from "next/cache";

import { readFormBody } from "@/lib/api/form-body";
import { STANDINGS_TAG } from "@/lib/cache-tags";
import type { PlayerOutcome } from "@/lib/db/mutations/players";
import type { Executor } from "@/lib/db/queries/executor";
import { querySquads } from "@/lib/db/queries/players";
import { parsePlayerForm } from "@/lib/player-form";

export const playerNotFound = () =>
  Response.json({ error: "Pemain tidak ditemukan." }, { status: 404 });

/** Isian pemain, termasuk pemeriksaan nama ganda di tim yang sama. */
export const readPlayerBody = (
  request: Request,
  db: Executor,
  teamId: number,
  exceptId: number | null,
) =>
  readFormBody(request, {
    fields: ["name", "jerseyNumber", "status"],
    numeric: ["jerseyNumber"],
    parse: async (values) =>
      parsePlayerForm(
        values,
        (await querySquads(db)).filter(
          (player) => player.teamId === teamId && player.id !== exceptId,
        ),
      ),
  });

export function playerResponse(outcome: PlayerOutcome, status = 200): Response {
  if (!outcome.ok) return playerNotFound();
  // Nama pemain ikut tampil di statistik pemain halaman klasemen.
  revalidateTag(STANDINGS_TAG, { expire: 0 });
  return Response.json({ player: outcome.player }, { status });
}
