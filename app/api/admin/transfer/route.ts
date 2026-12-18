import { revalidateTag } from "next/cache";

import { withAdmin } from "@/lib/api/admin";
import { readFormBody } from "@/lib/api/form-body";
import { STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { transferPlayer } from "@/lib/db/mutations/transfers";
import { queryTransfers } from "@/lib/db/queries/transfers";
import { parseId } from "@/lib/id";

const conflict = (error: string) => Response.json({ error }, { status: 409 });

/** POST /api/admin/transfer → pindahkan pemain ke tim lain selama bursa terbuka. */
export async function POST(request: Request) {
  return withAdmin("POST /api/admin/transfer", async ({ userId }) => {
    const body = await readFormBody(request, {
      fields: ["playerId", "teamId"],
      numeric: ["playerId", "teamId"],
      parse: (values) => {
        const playerId = parseId(values.playerId);
        const teamId = parseId(values.teamId);
        const errors = {
          ...(playerId ? {} : { playerId: "Pilih pemain yang pindah." }),
          ...(teamId ? {} : { teamId: "Pilih tim tujuan." }),
        };
        return playerId && teamId
          ? { ok: true as const, data: { playerId, toTeamId: teamId } }
          : { ok: false as const, errors };
      },
    });
    if ("response" in body) return body.response;

    const db = getDb();
    const outcome = await transferPlayer(db, body.data, userId);
    if (!outcome.ok) {
      switch (outcome.reason) {
        case "player_not_found":
          return Response.json(
            { error: "Pemain tidak ditemukan." },
            { status: 404 },
          );
        case "team_not_found":
          return Response.json(
            { error: "Tim tidak ditemukan." },
            { status: 404 },
          );
        case "same_team":
          return Response.json(
            {
              error: "Ada isian yang perlu diperbaiki.",
              errors: { teamId: "Pemain ini sudah di tim tersebut." },
            },
            { status: 422 },
          );
        case "window_closed":
          return conflict(
            "Bursa transfer sedang ditutup karena series sedang berjalan.",
          );
        case "squad_full":
          return conflict(
            `Tim tujuan sudah berisi ${outcome.limit} pemain aktif, batas musim ini.`,
          );
      }
    }

    revalidateTag(STANDINGS_TAG, { expire: 0 });
    const transfer = (await queryTransfers(db)).find(
      ({ id }) => id === outcome.id,
    );
    return Response.json({ transfer }, { status: 201 });
  });
}
