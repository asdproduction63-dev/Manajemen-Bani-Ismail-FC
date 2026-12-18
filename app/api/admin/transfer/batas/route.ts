import { revalidateTag } from "next/cache";

import { withAdmin } from "@/lib/api/admin";
import { readFormBody } from "@/lib/api/form-body";
import { STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { setSquadLimit } from "@/lib/db/mutations/transfers";
import { parseSquadLimit } from "@/lib/transfers";

/** PUT /api/admin/transfer/batas → ganti batas pemain aktif per tim musim ini. */
export async function PUT(request: Request) {
  return withAdmin("PUT /api/admin/transfer/batas", async () => {
    const body = await readFormBody(request, {
      fields: ["squadLimit"],
      numeric: ["squadLimit"],
      parse: (values) => parseSquadLimit(values.squadLimit),
    });
    if ("response" in body) return body.response;
    if (!(await setSquadLimit(getDb(), body.data))) {
      return Response.json(
        { error: "Belum ada musim aktif." },
        { status: 409 },
      );
    }
    revalidateTag(STANDINGS_TAG, { expire: 0 });
    return Response.json({ squadLimit: body.data });
  });
}
