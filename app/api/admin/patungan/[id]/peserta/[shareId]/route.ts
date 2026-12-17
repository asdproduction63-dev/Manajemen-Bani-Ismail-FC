import { withAdmin } from "@/lib/api/admin";
import { billLocked, billNotFound, billResponse } from "@/lib/api/bill-body";
import { readJsonObject, unprocessable } from "@/lib/api/form-body";
import { SHARE_NOTES_MAX } from "@/lib/bill-shares";
import { getDb } from "@/lib/db";
import { savePayment, type PaymentInput } from "@/lib/db/mutations/bills";
import { parseId } from "@/lib/id";

const shareNotFound = () =>
  Response.json(
    { error: "Peserta tidak ditemukan di tagihan ini." },
    { status: 404 },
  );

function parsePayment({
  status,
  notes,
}: Record<string, unknown>):
  | { ok: true; data: PaymentInput }
  | { ok: false; errors: Record<string, string> } {
  if (status === "unpaid") return { ok: true, data: { status } };
  if (status !== "paid")
    return { ok: false, errors: { status: "Pilih paid atau unpaid." } };
  if (notes === undefined) return { ok: true, data: { status } };
  if (notes !== null && typeof notes !== "string")
    return { ok: false, errors: { notes: "Catatan harus berupa teks." } };
  const text = notes?.trim() ?? "";
  return text.length > SHARE_NOTES_MAX
    ? {
        ok: false,
        errors: { notes: `Catatan paling panjang ${SHARE_NOTES_MAX} huruf.` },
      }
    : { ok: true, data: { status, notes: text || null } };
}

/**
 * PATCH /api/admin/patungan/<id>/peserta/<shareId>
 * → `{ "status": "paid", "notes": "Transfer" }` menandai lunas,
 *   `{ "status": "unpaid" }` membatalkannya.
 */
export async function PATCH(
  request: Request,
  { params }: RouteContext<"/api/admin/patungan/[id]/peserta/[shareId]">,
) {
  return withAdmin(
    "PATCH /api/admin/patungan/[id]/peserta/[shareId]",
    async ({ userId }) => {
      const raw = await params;
      const billId = parseId(raw.id);
      const shareId = parseId(raw.shareId);
      if (!billId) return billNotFound();
      if (!shareId) return shareNotFound();

      const body = await readJsonObject(request);
      if ("response" in body) return body.response;
      const payment = parsePayment(body.data);
      if (!payment.ok) return unprocessable(payment.errors);

      const outcome = await savePayment(
        getDb(),
        { billId, shareId, adminId: userId },
        payment.data,
      );
      if (outcome.ok) return billResponse(outcome.bill);
      if (outcome.reason === "locked") return billLocked();
      return outcome.reason === "share_not_found"
        ? shareNotFound()
        : billNotFound();
    },
  );
}
