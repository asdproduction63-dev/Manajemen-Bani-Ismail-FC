import { revalidateTag } from "next/cache";

import { withAdmin } from "@/lib/api/admin";
import { readJsonObject } from "@/lib/api/form-body";
import { SERIES_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { replaceLineup } from "@/lib/db/mutations/series";
import { parseId } from "@/lib/id";
import { parseLineupBody } from "@/lib/series-form";

type Context = RouteContext<"/api/admin/series/[id]/susunan">;

/** PUT /api/admin/series/<id>/susunan → ganti seluruh susunan pemain series. */
export async function PUT(request: Request, { params }: Context) {
  return withAdmin("PUT /api/admin/series/[id]/susunan", async () => {
    const id = parseId((await params).id);
    if (!id)
      return Response.json(
        { error: "Info series tidak ditemukan." },
        { status: 404 },
      );
    const body = await readJsonObject(request);
    if ("response" in body) return body.response;
    const input = parseLineupBody(body.data);
    if (!input.ok)
      return Response.json({ error: input.error }, { status: 422 });

    const outcome = await replaceLineup(getDb(), id, input.data);
    if (!outcome.ok) {
      switch (outcome.reason) {
        case "series_not_found":
          return Response.json(
            { error: "Info series tidak ditemukan." },
            { status: 404 },
          );
        case "player_not_found":
          return Response.json(
            {
              error:
                "Ada pemain yang sudah tidak terdaftar. Muat ulang halaman.",
            },
            { status: 422 },
          );
        case "two_captains":
          return Response.json(
            {
              error: "Satu tim hanya boleh punya satu kapten atau Plt. kapten.",
            },
            { status: 422 },
          );
      }
    }
    revalidateTag(SERIES_TAG, { expire: 0 });
    return Response.json({ series: outcome.series });
  });
}
