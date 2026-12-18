import { TeamLabel } from "@/components/team-label";
import { formatLongDay, formatShortDay, formatTime } from "@/lib/format";
import type { Transfer, TransferWindow } from "@/lib/transfers";

/** Keterangan bursa: terbuka sampai kapan, atau kenapa ditutup. */
export function WindowNote({ window }: { window: TransferWindow }) {
  if (!window.open)
    return (
      <>
        <p className="font-display text-2xl font-bold text-navy uppercase italic">
          Bursa ditutup
        </p>
        <p className="mt-1">
          Series sedang berjalan. Bursa dibuka lagi setelah semua laga hari itu
          selesai atau dibatalkan.
        </p>
      </>
    );
  return (
    <>
      <p className="font-display text-2xl font-bold text-navy uppercase italic">
        Bursa dibuka
      </p>
      <p className="mt-1">
        {window.closesAt
          ? `Pemain bisa pindah tim sampai ${formatLongDay(window.closesAt)}, pukul ${formatTime(window.closesAt)} WIB, saat laga pertama series berikutnya dimulai.`
          : "Pemain bisa pindah tim. Belum ada series berikutnya yang dijadwalkan."}
      </p>
    </>
  );
}

/** Daftar pindah tim, terbaru lebih dulu. */
export function TransferList({ transfers }: { transfers: Transfer[] }) {
  return (
    <ol className="border-t-2 border-navy">
      {transfers.map((transfer) => (
        <li
          key={transfer.id}
          className="grid gap-x-4 gap-y-1 border-b border-line py-3 sm:grid-cols-[8rem_1fr]"
        >
          <span className="text-sm text-muted tabular-nums">
            {formatShortDay(transfer.at)}
          </span>
          <p className="min-w-0">
            <span className="font-display text-xl font-semibold break-words">
              {transfer.playerName}
            </span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-muted">
              <span>dari</span>
              <TeamLabel team={transfer.fromTeam} />
              <span>ke</span>
              <span className="font-semibold text-ink">
                <TeamLabel team={transfer.toTeam} />
              </span>
            </span>
          </p>
        </li>
      ))}
    </ol>
  );
}
