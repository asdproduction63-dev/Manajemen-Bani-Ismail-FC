import type { PaymentSummary } from "@/lib/bills";
import { formatRupiah } from "@/lib/format";

/** Terkumpul dibanding total, dengan bar. Angkanya selalu ditulis sebagai teks. */
export function PaymentProgress({
  summary,
  tone = "light",
}: {
  summary: PaymentSummary;
  tone?: "light" | "navy";
}) {
  const navy = tone === "navy";
  return (
    <div>
      <p className="flex items-baseline justify-between gap-x-4">
        <span className="min-w-0">
          <strong
            className={`font-display font-bold tabular-nums ${navy ? "text-4xl sm:text-6xl" : "text-2xl text-navy"}`}
          >
            {formatRupiah(summary.collected)}
          </strong>{" "}
          <span className={navy ? "text-ondark" : "text-muted"}>
            terkumpul dari {formatRupiah(summary.total)}
          </span>
        </span>
        <span className="font-display text-xl font-semibold tabular-nums">
          {summary.percent}%
        </span>
      </p>
      <div
        aria-hidden="true"
        className={`mt-2 h-3 overflow-hidden rounded-[4px] border-2 ${navy ? "border-white" : "border-navy"}`}
      >
        <div
          className={`h-full ${navy ? "bg-white" : "bg-navy"}`}
          style={{ width: `${summary.percent}%` }}
        />
      </div>
      {summary.collected < summary.total ? (
        <p className={`mt-2 text-sm ${navy ? "text-ondark" : "text-muted"}`}>
          Masih kurang {formatRupiah(summary.total - summary.collected)}
        </p>
      ) : null}
    </div>
  );
}
