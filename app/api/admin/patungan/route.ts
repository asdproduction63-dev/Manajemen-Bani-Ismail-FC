import { connection } from "next/server";

import { withAdmin } from "@/lib/api/admin";
import { billResponse, readBillBody } from "@/lib/api/bill-body";
import { unprocessable } from "@/lib/api/form-body";
import { getDb } from "@/lib/db";
import { createBill } from "@/lib/db/mutations/bills";
import { queryAllBills } from "@/lib/db/queries/bills";
import { findActiveSeason } from "@/lib/db/queries/seasons";

/** GET /api/admin/patungan → semua tagihan musim aktif, termasuk yang dibatalkan. */
export async function GET() {
  await connection();
  return withAdmin("GET /api/admin/patungan", async () => {
    const db = getDb();
    const season = await findActiveSeason(db);
    return Response.json({
      season,
      bills: season ? await queryAllBills(db, season.id) : [],
    });
  });
}

/** POST /api/admin/patungan → buat tagihan di musim aktif, belum ada pesertanya. */
export async function POST(request: Request) {
  return withAdmin("POST /api/admin/patungan", async ({ userId }) => {
    const db = getDb();
    const season = await findActiveSeason(db);
    if (!season) {
      return Response.json({ error: "Belum ada musim aktif." }, { status: 409 });
    }
    const body = await readBillBody(request);
    if ("response" in body) return body.response;

    const outcome = await createBill(db, body.data, {
      seasonId: season.id,
      createdBy: userId,
    });
    return outcome.ok
      ? billResponse(outcome.bill, 201)
      : unprocessable(outcome.errors);
  });
}
