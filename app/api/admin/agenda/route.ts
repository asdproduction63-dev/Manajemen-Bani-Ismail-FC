import { revalidateTag } from "next/cache";
import { connection } from "next/server";

import { withAdmin } from "@/lib/api/admin";
import { readAgendaBody } from "@/lib/api/agenda-body";
import { AGENDA_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { insertAgendaItem } from "@/lib/db/mutations/agenda";
import { queryAgendaItems } from "@/lib/db/queries/agenda";
import { findActiveSeason } from "@/lib/db/queries/seasons";

/** GET /api/admin/agenda → semua kegiatan tambahan, termasuk yang sudah lewat. */
export async function GET() {
  await connection();
  return withAdmin("GET /api/admin/agenda", async () =>
    Response.json({ items: await queryAgendaItems(getDb()) }),
  );
}

/** POST /api/admin/agenda → tambah kegiatan di musim aktif. */
export async function POST(request: Request) {
  return withAdmin("POST /api/admin/agenda", async ({ userId }) => {
    const body = await readAgendaBody(request);
    if ("response" in body) return body.response;

    const db = getDb();
    const season = await findActiveSeason(db);
    const item = await insertAgendaItem(db, body.data, {
      createdBy: userId,
      seasonId: season?.id ?? null,
    });
    revalidateTag(AGENDA_TAG, { expire: 0 });
    return Response.json({ item }, { status: 201 });
  });
}
