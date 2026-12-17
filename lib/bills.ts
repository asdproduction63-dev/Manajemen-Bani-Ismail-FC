import type { Bill, BillShare } from "@/lib/types";

export type PaymentStatus = "unpaid" | "partial" | "paid";

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Belum lunas",
  partial: "Lunas sebagian",
  paid: "Lunas semua",
};

export type PaymentSummary = {
  collected: number;
  total: number;
  paidCount: number;
  count: number;
  /** 0 sampai 100; dibulatkan ke bawah supaya 100 hanya muncul saat lunas. */
  percent: number;
  status: PaymentStatus;
};

/** Ringkasan selalu dihitung dari bagian tiap peserta, tidak pernah disimpan. */
export function summarizeShares(shares: BillShare[]): PaymentSummary {
  const paid = shares.filter((share) => share.status === "paid");
  const sum = (list: BillShare[]) =>
    list.reduce((total, share) => total + share.amount, 0);
  const collected = sum(paid);
  const total = sum(shares);

  return {
    collected,
    total,
    paidCount: paid.length,
    count: shares.length,
    percent: total > 0 ? Math.floor((collected / total) * 100) : 0,
    status:
      paid.length === 0
        ? "unpaid"
        : paid.length === shares.length
          ? "paid"
          : "partial",
  };
}

/** Nominal per peserta; rentang bila admin memberi nominal berbeda. */
export function shareRange(shares: BillShare[]) {
  if (shares.length === 0) return null;
  const amounts = shares.map((share) => share.amount);
  return { min: Math.min(...amounts), max: Math.max(...amounts) };
}

/** Masih perlu dibayar: belum ditutup admin dan belum semua peserta lunas. */
export function isActiveBill(bill: Bill) {
  return (
    bill.status === "open" && summarizeShares(bill.shares).status !== "paid"
  );
}

/** `today` dan tenggat berformat YYYY-MM-DD, jadi bisa dibandingkan sebagai teks. */
export function isOverdue(bill: Bill, today: string) {
  return bill.dueDate !== null && bill.dueDate < today && isActiveBill(bill);
}

/** Yang aktif dulu, tenggat terdekat di atas; yang selesai di bawah. */
export function sortBills(bills: Bill[]) {
  const rank = (bill: Bill) => (isActiveBill(bill) ? 0 : 1);
  return [...bills].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
      a.id - b.id,
  );
}
