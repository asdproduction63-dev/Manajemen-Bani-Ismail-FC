import { revalidateTag } from "next/cache";

import { withAdmin } from "@/lib/api/admin";
import { dateTaken, readSeriesBody } from "@/lib/api/series-body";
import { SERIES_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { deleteSeries, updateSeries } from "@/lib/db/mutations/series";
import { parseId } from "@/lib/id";

type Context = RouteContext<"/api/admin/series/[id]">;

const notFound = () =>
  Response.json({ error: "Info series tidak ditemukan." }, { status: 404 });

/** PUT /api/admin/series/<id> → ganti isi info series (susunan tidak berubah). */
export async function PUT(request: Request, { params }: Context) {
  return withAdmin("PUT /api/admin/series/[id]", async () => {
    const id = parseId((await params).id);
    if (!id) return notFound();
    const body = await readSeriesBody(request);
    if ("response" in body) return body.response;

    const series = await updateSeries(getDb(), id, body.data);
    if (series === "date_taken") return dateTaken();
    if (!series) return notFound();
    revalidateTag(SERIES_TAG, { expire: 0 });
    return Response.json({ series });
  });
}

/** DELETE /api/admin/series/<id> → hapus info series beserta susunannya. */
export async function DELETE(_request: Request, { params }: Context) {
  return withAdmin("DELETE /api/admin/series/[id]", async () => {
    const id = parseId((await params).id);
    if (!id || !(await deleteSeries(getDb(), id))) return notFound();
    revalidateTag(SERIES_TAG, { expire: 0 });
    return new Response(null, { status: 204 });
  });
}
