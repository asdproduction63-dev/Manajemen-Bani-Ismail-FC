import { withAdmin } from "@/lib/api/admin";
import { billLocked, billNotFound, billResponse } from "@/lib/api/bill-body";
import { readJsonObject, unprocessable } from "@/lib/api/form-body";
import { badRequest } from "@/lib/api/params";
import { getDb } from "@/lib/db";
import { saveShares } from "@/lib/db/mutations/bills";
import { parseId } from "@/lib/id";

/**
 * PUT /api/admin/patungan/<id>/peserta → ganti semua peserta dan nominalnya:
 * `{ "shares": { "tim-1": 50000, "pemain-7": "25.000" } }`.
 */
export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/admin/patungan/[id]/peserta">,
) {
  return withAdmin("PUT /api/admin/patungan/[id]/peserta", async () => {
    const id = parseId((await params).id);
    if (!id) return billNotFound();
    const body = await readJsonObject(request);
    if ("response" in body) return body.response;
    const { shares } = body.data;
    if (typeof shares !== "object" || shares === null || Array.isArray(shares))
      return badRequest("Isi shares dengan nominal per peserta.");

    const draft = Object.fromEntries(
      Object.entries(shares).map(([key, amount]) => [
        key,
        typeof amount === "string" || typeof amount === "number"
          ? String(amount)
          : "",
      ]),
    );
    const outcome = await saveShares(getDb(), id, draft);
    if (outcome.ok) return billResponse(outcome.bill);
    if (outcome.reason === "invalid") return unprocessable(outcome.errors);
    return outcome.reason === "locked" ? billLocked() : billNotFound();
  });
}
