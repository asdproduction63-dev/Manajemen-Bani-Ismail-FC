import type { AdminBill, Bill, BillShare } from "@/lib/types";

export type PaymentStatus = "unpaid" | "partial" | "paid";

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Belum lunas",
  partial: "Lunas sebagian",
  paid: "Lunas semua",
};

/** Keterangan untuk umum pada tagihan yang ditutup admin. */
export const CLOSED_NOTE = "Tagihan ini sudah ditutup dan tidak ditagih lagi.";

/** Perubahan status yang diizinkan dari tiap status tagihan. */
export const NEXT_BILL_STATUS: Record<Bill["status"], Bill["status"][]> = {
  open: ["closed", "cancelled"],
  closed: ["open", "cancelled"],
  cancelled: ["open"],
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
export function sortBills<T extends Bill>(bills: T[]) {
  const rank = (bill: Bill) => (isActiveBill(bill) ? 0 : 1);
  return [...bills].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
      a.id - b.id,
  );
}

/** Uang yang belum masuk; tanpa peserta, seluruh total biaya dianggap belum masuk. */
export function amountDue(bill: AdminBill) {
  if (bill.shares.length === 0) return bill.totalAmount;
  const { total, collected } = summarizeShares(bill.shares);
  return total - collected;
}

export type AdminBillGroup<T extends Bill = Bill> = {
  key: "active" | "done" | "cancelled";
  label: string;
  bills: T[];
};

/** Tagihan menurut pekerjaan admin. Kelompok kosong tidak ikut. */
export function groupBillsForAdmin<T extends Bill>(
  bills: T[],
): AdminBillGroup<T>[] {
  const sorted = sortBills(bills);
  const groups: AdminBillGroup<T>[] = [
    {
      key: "active",
      label: "Masih ditagih",
      bills: sorted.filter(isActiveBill),
    },
    {
      key: "done",
      label: "Selesai",
      bills: sorted.filter(
        (bill) => bill.status !== "cancelled" && !isActiveBill(bill),
      ),
    },
    {
      key: "cancelled",
      label: "Dibatalkan",
      bills: sorted.filter((bill) => bill.status === "cancelled"),
    },
  ];
  return groups.filter((group) => group.bills.length > 0);
}
