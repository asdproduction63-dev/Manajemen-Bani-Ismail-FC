import { withAdmin } from "@/lib/api/admin";
import {
  matchNotFound,
  matchResponse,
  readMatchBody,
} from "@/lib/api/match-body";
import { getDb } from "@/lib/db";
import { updateSchedule } from "@/lib/db/mutations/matches";
import { queryMatchContext } from "@/lib/db/queries/matches";
import { parseId } from "@/lib/id";

/**
 * PUT /api/admin/pertandingan/<id> → ganti jadwal. Pembatalan memakai
 * `status: "cancelled"`, dan `status: "scheduled"` menghidupkan laga batal.
 */
export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/pertandingan/[id]">,
) {
  return withAdmin("PUT /api/admin/pertandingan/[id]", async () => {
    const id = parseId((await params).id);
    if (!id) return matchNotFound();
    const db = getDb();
    const context = await queryMatchContext(db, id);
    if (!context) return matchNotFound();

    const { seasonId } = context;
    const body = await readMatchBody(request, db, { seasonId, exceptId: id });
    if ("response" in body) return body.response;

    if (!(await updateSchedule(db, id, body.data))) {
      return Response.json(
        {
          error:
            "Laga yang sedang berlangsung atau selesai tidak bisa diubah jadwalnya.",
        },
        { status: 409 },
      );
    }
    return matchResponse(db, { id, seasonId });
  });
}
