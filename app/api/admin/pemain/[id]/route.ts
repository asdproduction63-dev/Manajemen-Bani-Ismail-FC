import { revalidateTag } from "next/cache";

import { withAdmin } from "@/lib/api/admin";
import {
  playerNotFound,
  playerResponse,
  readPlayerBody,
} from "@/lib/api/player-body";
import { SERIES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { deletePlayer, updatePlayer } from "@/lib/db/mutations/players";
import { querySquads } from "@/lib/db/queries/players";
import { parseId } from "@/lib/id";

/** PUT /api/admin/pemain/<id> → ganti nama, nomor punggung, atau status pemain. */
export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/pemain/[id]">,
) {
  return withAdmin("PUT /api/admin/pemain/[id]", async () => {
    const id = parseId((await params).id);
    if (!id) return playerNotFound();
    const db = getDb();
    const player = (await querySquads(db)).find((item) => item.id === id);
    if (!player) return playerNotFound();
    const body = await readPlayerBody(request, db, player.teamId, id);
    if ("response" in body) return body.response;
    return playerResponse(await updatePlayer(db, id, body.data));
  });
}

/** DELETE /api/admin/pemain/<id> → hapus pemain yang belum punya gol, assist, atau tagihan. */
export async function DELETE(
  _request: Request,
  { params }: RouteContext<"/api/admin/pemain/[id]">,
) {
  return withAdmin("DELETE /api/admin/pemain/[id]", async () => {
    const id = parseId((await params).id);
    if (!id) return playerNotFound();
    const outcome = await deletePlayer(getDb(), id);
    switch (outcome) {
      case "not_found":
        return playerNotFound();
      case "has_goals":
        return Response.json(
          {
            error:
              "Pemain ini punya catatan gol atau assist, jadi tidak bisa dihapus supaya klasemen tetap benar. Nonaktifkan saja lewat menu Tim.",
          },
          { status: 409 },
        );
      case "has_bills":
        return Response.json(
          {
            error:
              "Pemain ini masih punya bagian tagihan patungan. Hapus atau pindahkan tagihannya dulu, atau nonaktifkan pemainnya.",
          },
          { status: 409 },
        );
    }
    revalidateTag(STANDINGS_TAG, { expire: 0 });
    revalidateTag(SERIES_TAG, { expire: 0 });
    return new Response(null, { status: 204 });
  });
}
