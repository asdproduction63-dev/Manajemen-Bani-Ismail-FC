import { connection } from "next/server";

import { withAdmin } from "@/lib/api/admin";
import {
  billLocked,
  billNotFound,
  billResponse,
  readBillBody,
} from "@/lib/api/bill-body";
import { unprocessable } from "@/lib/api/form-body";
import { getDb } from "@/lib/db";
import { editBill } from "@/lib/db/mutations/bills";
import { queryAdminBill } from "@/lib/db/queries/bills";
import { parseId } from "@/lib/id";

type Context = RouteContext<"/api/admin/patungan/[id]">;

/** GET /api/admin/patungan/<id> → satu tagihan beserta pesertanya. */
export async function GET(_request: Request, { params }: Context) {
  await connection();
  return withAdmin("GET /api/admin/patungan/[id]", async () => {
    const id = parseId((await params).id);
    const bill = id ? await queryAdminBill(getDb(), id) : null;
    return bill ? Response.json({ bill }) : billNotFound();
  });
}

/** PUT /api/admin/patungan/<id> → koreksi isi dan total tagihan yang masih terbuka. */
export async function PUT(request: Request, { params }: Context) {
  return withAdmin("PUT /api/admin/patungan/[id]", async () => {
    const id = parseId((await params).id);
    if (!id) return billNotFound();
    const body = await readBillBody(request);
    if ("response" in body) return body.response;

    const outcome = await editBill(getDb(), id, body.data);
    if (outcome.ok) return billResponse(outcome.bill);
    if (outcome.reason === "invalid") return unprocessable(outcome.errors);
    return outcome.reason === "locked" ? billLocked() : billNotFound();
  });
}
