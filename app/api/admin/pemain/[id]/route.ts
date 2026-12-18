import { withAdmin } from "@/lib/api/admin";
import {
  playerNotFound,
  playerResponse,
  readPlayerBody,
} from "@/lib/api/player-body";
import { getDb } from "@/lib/db";
import { updatePlayer } from "@/lib/db/mutations/players";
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
