import { parseId } from "@/lib/id";
import { parseRupiah, rupiahError, toRupiahInput } from "@/lib/rupiah";
import type { AdminBill, Bill } from "@/lib/types";

export const BILL_TITLE_MAX = 120;
export const BILL_DESCRIPTION_MAX = 500;

export const SPLIT_METHOD_LABEL: Record<Bill["splitMethod"], string> = {
  per_team: "Per tim",
  per_player: "Per pemain",
};

/** Kaitan tagihan: iuran satu musim atau biaya satu laga. */
export const BILL_SCOPE_LABEL = {
  season: "Satu musim",
  match: "Pertandingan tertentu",
} as const;

export type BillFormValues = {
  title: string;
  totalAmount: string;
  splitMethod: string;
  dueDate: string;
  scope: string;
  matchId: string;
  description: string;
};
export type BillFormErrors = Partial<Record<keyof BillFormValues, string>>;

export type BillFormData = Pick<
  AdminBill,
  | "title"
  | "totalAmount"
  | "splitMethod"
  | "dueDate"
  | "matchId"
  | "description"
>;

export const toBillFormValues = (bill: AdminBill | null): BillFormValues => ({
  title: bill?.title ?? "",
  totalAmount: bill ? toRupiahInput(bill.totalAmount) : "",
  splitMethod: bill?.splitMethod ?? "per_team",
  dueDate: bill?.dueDate ?? "",
  scope: bill?.matchId ? "match" : "season",
  matchId: bill?.matchId ? String(bill.matchId) : "",
  description: bill?.description ?? "",
});

/** Tanggal kalender YYYY-MM-DD yang benar-benar ada, tahun 2000 sampai 2100. */
function isDate(text: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return false;
  const year = date.getUTCFullYear();
  return date.toISOString().startsWith(text) && year >= 2000 && year <= 2100;
}

export function parseBillForm(
  values: BillFormValues,
  matchIds: number[],
): { ok: true; data: BillFormData } | { ok: false; errors: BillFormErrors } {
  const errors: BillFormErrors = {};
  const title = values.title.trim().replace(/\s+/g, " ");
  const description = values.description.trim();
  const dueDate = values.dueDate.trim();
  const matchId = values.scope === "match" ? parseId(values.matchId) : null;

  if (!title) errors.title = "Isi judul tagihan.";
  else if (title.length > BILL_TITLE_MAX)
    errors.title = `Judul paling panjang ${BILL_TITLE_MAX} huruf.`;

  const amountError = rupiahError(values.totalAmount, "total biaya");
  if (amountError) errors.totalAmount = amountError;

  if (!Object.hasOwn(SPLIT_METHOD_LABEL, values.splitMethod))
    errors.splitMethod = "Pilih cara membagi.";
  if (dueDate && !isDate(dueDate))
    errors.dueDate = "Periksa tanggal dan tahunnya.";
  if (!Object.hasOwn(BILL_SCOPE_LABEL, values.scope))
    errors.scope = "Pilih kaitan tagihan.";
  else if (values.scope === "match") {
    if (!values.matchId) errors.matchId = "Pilih pertandingannya.";
    else if (matchId === null || !matchIds.includes(matchId))
      errors.matchId = "Pertandingan ini tidak ada di musim ini.";
  }
  if (description.length > BILL_DESCRIPTION_MAX)
    errors.description = `Keterangan paling panjang ${BILL_DESCRIPTION_MAX} huruf.`;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      title,
      totalAmount: parseRupiah(values.totalAmount)!,
      splitMethod: values.splitMethod as Bill["splitMethod"],
      dueDate: dueDate || null,
      matchId,
      description: description || null,
    },
  };
}
