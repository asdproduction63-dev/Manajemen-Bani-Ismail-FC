import { withAdmin } from "@/lib/api/admin";
import { billNotFound, billResponse } from "@/lib/api/bill-body";
import { readJsonObject, unprocessable } from "@/lib/api/form-body";
import { NEXT_BILL_STATUS } from "@/lib/bills";
import { getDb } from "@/lib/db";
import { changeBillStatus } from "@/lib/db/mutations/bills";
import { parseId } from "@/lib/id";
import type { Bill } from "@/lib/types";

const isBillStatus = (value: unknown): value is Bill["status"] =>
  typeof value === "string" && Object.hasOwn(NEXT_BILL_STATUS, value);

/**
 * PUT /api/admin/patungan/<id>/status → `{ "status": "cancelled" }` membatalkan,
 * "closed" menutup, "open" membuka lagi.
 */
export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/patungan/[id]/status">,
) {
  return withAdmin("PUT /api/admin/patungan/[id]/status", async () => {
    const id = parseId((await params).id);
    if (!id) return billNotFound();
    const body = await readJsonObject(request);
    if ("response" in body) return body.response;
    const { status } = body.data;
    if (!isBillStatus(status))
      return unprocessable({ status: "Pilih open, closed, atau cancelled." });

    const outcome = await changeBillStatus(getDb(), id, status);
    if (outcome.ok) return billResponse(outcome.bill);
    return outcome.reason === "not_found"
      ? billNotFound()
      : Response.json(
          { error: "Tagihan yang dibatalkan harus dibuka lagi dulu." },
          { status: 409 },
        );
  });
}
