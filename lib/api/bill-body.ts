import { revalidateTag } from "next/cache";

import { readFormBody } from "@/lib/api/form-body";
import type { BillFormValues } from "@/lib/bill-form";
import { BILLS_TAG } from "@/lib/cache-tags";
import type { AdminBill } from "@/lib/types";

const FIELDS: (keyof BillFormValues)[] = [
  "title",
  "totalAmount",
  "splitMethod",
  "dueDate",
  "scope",
  "matchId",
  "description",
];

/** Isian tagihan mentah; aturannya diperiksa saat disimpan. */
export const readBillBody = (request: Request) =>
  readFormBody(request, {
    fields: FIELDS,
    numeric: ["totalAmount", "matchId"],
    parse: (values: BillFormValues) => ({ ok: true, data: values }),
  });

export const billNotFound = () =>
  Response.json({ error: "Tagihan tidak ditemukan." }, { status: 404 });

export const billLocked = () =>
  Response.json(
    { error: "Tagihan ini sudah ditutup atau dibatalkan. Buka lagi dulu." },
    { status: 409 },
  );

/** Menyegarkan cache tagihan, lalu mengembalikan tagihan yang tersimpan. */
export function billResponse(bill: AdminBill, status = 200): Response {
  revalidateTag(BILLS_TAG, { expire: 0 });
  return Response.json({ bill }, { status });
}
