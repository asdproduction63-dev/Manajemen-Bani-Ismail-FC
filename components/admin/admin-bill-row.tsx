import type { ReactNode } from "react";

import { PaymentBadge } from "@/components/patungan/payment-badge";
import { PaymentProgress } from "@/components/patungan/payment-progress";
import { isOverdue, summarizeShares } from "@/lib/bills";
import { formatDate, formatRupiah, formatShortDay } from "@/lib/format";
import type { AdminBill, Match } from "@/lib/types";

/** Satu tagihan di panel admin: tenggat, jumlah yang sudah bayar, dan uang terkumpul. */
export function AdminBillRow({
  bill,
  match,
  today,
  actions,
}: {
  bill: AdminBill;
  /** Laga terkait, atau null untuk iuran satu musim. */
  match: Match | null;
  /** YYYY-MM-DD, WIB. */
  today: string;
  /** Tombol aksi untuk tagihan ini. */
  actions?: ReactNode;
}) {
  const summary = summarizeShares(bill.shares);
  const isCancelled = bill.status === "cancelled";
  const unit = bill.splitMethod === "per_team" ? "tim" : "orang";

  return (
    <li className="border-b border-line py-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h3
          className={`min-w-0 font-display text-2xl leading-tight font-bold break-words ${isCancelled ? "text-muted" : "text-navy"}`}
        >
          {bill.title}
        </h3>
        {isCancelled || bill.shares.length === 0 ? null : (
          <PaymentBadge status={summary.status} />
        )}
      </div>
      <p className="mt-1 text-muted">
        {bill.dueDate
          ? `Batas waktu ${formatDate(bill.dueDate)}`
          : "Tanpa batas waktu"}
        {isOverdue(bill, today) ? (
          <strong className="font-semibold text-navy"> (sudah lewat)</strong>
        ) : null}
      </p>
      <p>
        Untuk{" "}
        {match
          ? `${match.homeTeam.name} lawan ${match.awayTeam.name}, ${formatShortDay(match.matchDate)}`
          : "satu musim"}
      </p>
      <p>Total biaya {formatRupiah(bill.totalAmount)}</p>
      {bill.shares.length === 0 ? (
        <p className="mt-2 font-semibold">Belum ada peserta.</p>
      ) : (
        <>
          <p>
            {summary.paidCount} dari {summary.count} {unit} sudah bayar
            {bill.status === "closed" ? ", tagihan ditutup" : ""}
          </p>
          {isCancelled ? null : (
            <div className="mt-3 max-w-xl">
              <PaymentProgress summary={summary} />
            </div>
          )}
        </>
      )}
      {actions ? (
        <div className="mt-4 flex flex-wrap gap-3">{actions}</div>
      ) : null}
    </li>
  );
}
