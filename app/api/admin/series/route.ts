import { revalidateTag } from "next/cache";

import { withAdmin } from "@/lib/api/admin";
import { dateTaken, readSeriesBody } from "@/lib/api/series-body";
import { SERIES_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { insertSeries } from "@/lib/db/mutations/series";
import { findActiveSeason } from "@/lib/db/queries/seasons";

/** POST /api/admin/series → tambah info series di musim aktif. */
export async function POST(request: Request) {
  return withAdmin("POST /api/admin/series", async ({ userId }) => {
    const body = await readSeriesBody(request);
    if ("response" in body) return body.response;

    const db = getDb();
    const season = await findActiveSeason(db);
    const series = await insertSeries(db, body.data, {
      createdBy: userId,
      seasonId: season?.id ?? null,
    });
    if (series === "date_taken") return dateTaken();
    revalidateTag(SERIES_TAG, { expire: 0 });
    return Response.json({ series }, { status: 201 });
  });
}
