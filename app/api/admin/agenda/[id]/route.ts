import { revalidateTag } from "next/cache";

import { withAdmin } from "@/lib/api/admin";
import { readAgendaBody } from "@/lib/api/agenda-body";
import { AGENDA_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { deleteAgendaItem, updateAgendaItem } from "@/lib/db/mutations/agenda";
import { parseId } from "@/lib/id";

type Context = RouteContext<"/api/admin/agenda/[id]">;

const notFound = () =>
  Response.json({ error: "Kegiatan tidak ditemukan." }, { status: 404 });

/** PUT /api/admin/agenda/<id> → ganti seluruh isi kegiatan. */
export async function PUT(request: Request, { params }: Context) {
  return withAdmin("PUT /api/admin/agenda/[id]", async () => {
    const id = parseId((await params).id);
    if (!id) return notFound();
    const body = await readAgendaBody(request);
    if ("response" in body) return body.response;

    const item = await updateAgendaItem(getDb(), id, body.data);
    if (!item) return notFound();
    revalidateTag(AGENDA_TAG, { expire: 0 });
    return Response.json({ item });
  });
}

/** DELETE /api/admin/agenda/<id> → hapus kegiatan. */
export async function DELETE(_request: Request, { params }: Context) {
  return withAdmin("DELETE /api/admin/agenda/[id]", async () => {
    const id = parseId((await params).id);
    if (!id || !(await deleteAgendaItem(getDb(), id))) return notFound();
    revalidateTag(AGENDA_TAG, { expire: 0 });
    return new Response(null, { status: 204 });
  });
}
