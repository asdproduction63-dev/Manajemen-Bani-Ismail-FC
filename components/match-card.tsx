import Link from "next/link";

import { TeamColor } from "@/components/team-label";
import { formatShortDay, formatTime } from "@/lib/format";
import { visibleScore } from "@/lib/match-status";
import type { Match, Team } from "@/lib/types";

const box =
  "flex min-w-20 flex-col items-center rounded-[4px] px-3 py-1 font-display leading-none";
const big = "text-2xl font-bold tabular-nums";
const small = "mt-0.5 text-xs font-semibold uppercase";

function TeamSide({
  team,
  align,
  muted,
  shortName,
}: {
  team: Team;
  align: "left" | "right";
  muted: boolean;
  shortName: boolean;
}) {
  return (
    <span
      className={`flex min-w-0 items-center gap-2 ${align === "right" ? "flex-row-reverse text-right" : ""} ${muted ? "text-muted" : ""}`}
    >
      <TeamColor color={team.color} />
      <span className="min-w-0 break-words">
        {shortName ? (
          team.shortName
        ) : (
          <>
            <span className="sm:hidden">{team.shortName}</span>
            <span className="hidden sm:inline">{team.name}</span>
          </>
        )}
      </span>
    </span>
  );
}

function Score({ match }: { match: Match }) {
  const score = visibleScore(match) ?? { home: 0, away: 0 };
  return (
    <span className={big}>
      <span className="sr-only">skor </span>
      {score.home}
      <span aria-hidden="true">–</span>
      <span className="sr-only"> lawan </span>
      {score.away}
    </span>
  );
}

/** Kotak tengah: jam, skor live, skor akhir, atau keterangan batal. */
function Center({ match }: { match: Match }) {
  switch (match.status) {
    case "live":
      return (
        <span className={`${box} bg-accent text-white`}>
          <Score match={match} />
          <span className={small}>Live</span>
        </span>
      );
    case "finished":
      return (
        <span className={`${box} bg-tint text-navy`}>
          <Score match={match} />
          <span className={small}>Selesai</span>
        </span>
      );
    case "cancelled":
      return (
        <span className={`${box} border-2 border-line text-muted`}>
          <span className="text-xl font-bold">Batal</span>
          <span className={small}>
            <span className="sr-only">semula pukul </span>
            <span className="line-through">{formatTime(match.matchDate)}</span>
          </span>
        </span>
      );
    default:
      return (
        <time
          dateTime={match.matchDate}
          className={`${box} border-2 border-navy text-navy`}
        >
          <span className="sr-only">pukul </span>
          <span className={big}>{formatTime(match.matchDate)}</span>
        </time>
      );
  }
}

/**
 * Kartu info satu pertandingan: tim kandang di kiri, jam atau skor di tengah,
 * tim tandang di kanan, lalu tanggal dan lokasi bila belum ditulis di judul kelompok.
 * Seluruh kartu membuka halaman detail pertandingan.
 */
export function MatchCard({
  match,
  showDate = true,
  showVenue = true,
  shortNames = false,
}: {
  match: Match;
  /** Matikan bila kartu berada di bawah judul tanggal. */
  showDate?: boolean;
  /** Matikan bila lokasi sudah ditulis di judul kelompok. */
  showVenue?: boolean;
  /** Pakai nama singkat di semua lebar, untuk kolom sempit seperti beranda. */
  shortNames?: boolean;
}) {
  const meta = [
    showDate ? formatShortDay(match.matchDate) : null,
    showVenue ? (match.venue ?? "Lokasi belum ada") : null,
  ].filter(Boolean);
  const cancelled = match.status === "cancelled";
  // Laga selesai: tim yang kalah diredupkan supaya pemenang langsung terlihat.
  const finished = match.status === "finished";
  const { home, away } = visibleScore(match) ?? { home: 0, away: 0 };
  const homeMuted = cancelled || (finished && home < away);
  const awayMuted = cancelled || (finished && away < home);

  return (
    <Link
      href={`/pertandingan/${match.id}`}
      className="block py-3 hover:bg-tint active:bg-line"
    >
      <span className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 font-display text-xl font-semibold leading-tight sm:gap-6">
        <TeamSide
          team={match.homeTeam}
          align="right"
          muted={homeMuted}
          shortName={shortNames}
        />
        <Center match={match} />
        <span className="sr-only">melawan</span>
        <TeamSide
          team={match.awayTeam}
          align="left"
          muted={awayMuted}
          shortName={shortNames}
        />
      </span>
      {meta.length > 0 ? (
        <span className="mt-1 block text-center text-sm text-muted">
          {meta.join(", ")}
        </span>
      ) : null}
    </Link>
  );
}
