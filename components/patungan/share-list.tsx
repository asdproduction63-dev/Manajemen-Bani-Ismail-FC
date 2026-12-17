import Link from "next/link";

import { TeamColor } from "@/components/team-label";
import { formatLongDay, formatRupiah, formatTime } from "@/lib/format";
import type { BillShare } from "@/lib/types";

function ShareStatus({ paid }: { paid: boolean }) {
  return (
    <span
      className={`inline-flex min-w-24 justify-center rounded-[4px] border-2 border-navy px-2 py-0.5 text-sm font-semibold ${paid ? "bg-navy text-white" : "text-navy"}`}
    >
      {paid ? "Sudah bayar" : "Belum bayar"}
    </span>
  );
}

/** Peserta satu tagihan, yang belum bayar di atas. */
export function ShareList({
  shares,
  showPayment = false,
}: {
  shares: BillShare[];
  /** Tampilkan waktu bayar dan catatan admin, untuk halaman detail. */
  showPayment?: boolean;
}) {
  const ordered = [
    ...shares.filter((share) => share.status === "unpaid"),
    ...shares.filter((share) => share.status === "paid"),
  ];

  return (
    <ul>
      {ordered.map((share) => {
        const paid = share.status === "paid";
        return (
          <li
            key={share.id}
            className="flex items-center justify-between gap-4 border-b border-line py-2"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-semibold">
                <TeamColor color={share.team?.color ?? null} />
                {share.team ? (
                  <Link
                    href={`/tim/${share.team.id}`}
                    className="inline-flex min-h-11 min-w-0 items-center break-words underline-offset-4 hover:underline"
                  >
                    {share.name}
                  </Link>
                ) : (
                  <span className="min-w-0 break-words">{share.name}</span>
                )}
              </p>
              <p className="text-sm text-muted">
                {formatRupiah(share.amount)}
                {showPayment && paid && share.paidAt
                  ? `, dikonfirmasi ${formatLongDay(share.paidAt)} pukul ${formatTime(share.paidAt)}`
                  : ""}
              </p>
              {showPayment && share.notes ? (
                <p className="text-sm break-words text-muted">
                  Catatan: {share.notes}
                </p>
              ) : null}
            </div>
            <span className="shrink-0">
              <ShareStatus paid={paid} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
