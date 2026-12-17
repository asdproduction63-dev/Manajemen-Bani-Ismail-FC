import Link from "next/link";

import { PaymentBadge } from "@/components/patungan/payment-badge";
import { PaymentProgress } from "@/components/patungan/payment-progress";
import { ShareList } from "@/components/patungan/share-list";
import {
  CLOSED_NOTE,
  isOverdue,
  shareRange,
  summarizeShares,
} from "@/lib/bills";
import { formatDate, formatRupiah, formatShortDay } from "@/lib/format";
import type { Bill, Match } from "@/lib/types";

export function BillCard({
  bill,
  match,
  today,
}: {
  bill: Bill;
  /** Laga terkait, atau null untuk iuran satu musim. */
  match: Match | null;
  /** YYYY-MM-DD, WIB. */
  today: string;
}) {
  const summary = summarizeShares(bill.shares);
  const range = shareRange(bill.shares);
  const hasShares = bill.shares.length > 0;
  const unit = bill.splitMethod === "per_team" ? "tim" : "orang";

  return (
    <article className="border-t-2 border-navy py-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h3 className="min-w-0 font-display text-2xl leading-tight font-bold break-words text-navy">
          <Link
            href={`/patungan/${bill.id}`}
            className="inline-flex min-h-11 items-center underline-offset-4 hover:underline active:opacity-70"
          >
            {bill.title}
          </Link>
        </h3>
        {hasShares ? <PaymentBadge status={summary.status} /> : null}
      </div>
      {bill.description ? (
        <p className="mt-1 max-w-prose text-muted">{bill.description}</p>
      ) : null}
      <dl className="mt-3 mb-4 flex flex-wrap gap-x-10 gap-y-2">
        <div>
          <dt className="text-sm text-muted">Nominal per {unit}</dt>
          <dd className="font-semibold">
            {!range
              ? "Belum ada peserta"
              : range.min === range.max
                ? formatRupiah(range.min)
                : `${formatRupiah(range.min)} sampai ${formatRupiah(range.max)}`}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Untuk</dt>
          <dd className="font-semibold">
            {match
              ? `${match.homeTeam.name} lawan ${match.awayTeam.name}, ${formatShortDay(match.matchDate)}`
              : "Satu musim"}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Batas waktu</dt>
          <dd className="font-semibold">
            {bill.dueDate ? formatDate(bill.dueDate) : "Tidak ada"}
            {isOverdue(bill, today) ? " (sudah lewat)" : ""}
          </dd>
        </div>
        {hasShares ? (
          <div>
            <dt className="text-sm text-muted">Sudah bayar</dt>
            <dd className="font-semibold">
              {summary.paidCount} dari {summary.count} {unit}
            </dd>
          </div>
        ) : null}
      </dl>
      {hasShares ? <PaymentProgress summary={summary} /> : null}
      {bill.status === "closed" ? (
        <p className="mt-2 font-semibold">{CLOSED_NOTE}</p>
      ) : null}
      {hasShares ? (
        <details className="mt-3">
          <summary className="inline-block cursor-pointer py-2.5 font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4">
            Lihat siapa yang sudah bayar
          </summary>
          <div className="mt-1 border-t border-line">
            <ShareList shares={bill.shares} />
          </div>
        </details>
      ) : null}
      <Link
        href={`/patungan/${bill.id}`}
        aria-label={`Detail pembayaran ${bill.title}`}
        className="inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
      >
        Detail pembayaran
      </Link>
    </article>
  );
}
