import Link from "next/link";
import { MatchFaceOff } from "@/components/match-face-off";
import { TeamLabel } from "@/components/team-label";
import { formatDay, formatShortDay } from "@/lib/format";
import type { Match, Team } from "@/lib/types";

function ScoreLine({
  team,
  score,
  isWinner,
}: {
  team: Team;
  score: number;
  isWinner: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 ${isWinner ? "font-bold text-navy" : "font-medium text-muted"}`}
    >
      <TeamLabel team={team} />
      <span className="text-2xl tabular-nums">{score}</span>
    </div>
  );
}

function ResultRow({ match }: { match: Match }) {
  const home = match.homeScore ?? 0;
  const away = match.awayScore ?? 0;

  return (
    <li className="border-t border-line">
      <Link
        href={`/pertandingan/${match.id}`}
        className="block py-4 underline-offset-4 hover:underline active:opacity-70"
      >
        <span className="text-sm text-muted">
          <time dateTime={match.matchDate}>
            {formatShortDay(match.matchDate)}
          </time>
          {match.venue ? `, ${match.venue}` : ""}
        </span>
        <div className="mt-1 font-display text-xl leading-tight">
          <ScoreLine
            team={match.homeTeam}
            score={home}
            isWinner={home > away}
          />
          <ScoreLine
            team={match.awayTeam}
            score={away}
            isWinner={away > home}
          />
        </div>
      </Link>
    </li>
  );
}

/** `highlightLatest` menampilkan hasil pertama sebagai sorotan besar. */
export function ResultList({
  matches,
  highlightLatest = false,
  emptyText = "Belum ada pertandingan selesai. Skor akhir muncul di sini setelah admin memasukkan hasil.",
}: {
  matches: Match[];
  highlightLatest?: boolean;
  emptyText?: string;
}) {
  if (matches.length === 0) {
    return <p className="border-y border-line py-6 text-muted">{emptyText}</p>;
  }

  const latest = highlightLatest ? matches[0] : null;
  const rest = latest ? matches.slice(1) : matches;

  return (
    <>
      {latest && (
        <Link
          href={`/pertandingan/${latest.id}`}
          className="group mb-8 block border-y-2 border-navy text-navy active:opacity-80"
        >
          <MatchFaceOff match={latest} tone="light" />
          <p className="border-t-2 border-navy/30 py-3 text-center underline-offset-4 group-hover:underline">
            {formatDay(latest.matchDate)}
            {latest.venue ? `, ${latest.venue}` : ""}
          </p>
        </Link>
      )}
      <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((match) => (
          <ResultRow key={match.id} match={match} />
        ))}
      </ul>
    </>
  );
}
