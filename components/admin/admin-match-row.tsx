import Link from "next/link";
import type { ReactNode } from "react";

import { TeamLabel } from "@/components/team-label";
import { formatTime } from "@/lib/format";
import { visibleScore } from "@/lib/match-status";
import type { AdminMatch } from "@/lib/types";

/** Satu laga di panel admin: jam, kedua tim, dan skor bila sudah ada. */
export function AdminMatchRow({
  match,
  showVenue,
  actions,
}: {
  match: AdminMatch;
  showVenue: boolean;
  /** Tombol aksi untuk laga ini. */
  actions?: ReactNode;
}) {
  const score = visibleScore(match);
  return (
    <li className="border-b border-line py-3">
      <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-x-4 gap-y-3 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto]">
        <time
          dateTime={match.matchDate}
          className={`font-display text-xl leading-tight font-bold tabular-nums ${match.status === "cancelled" ? "text-muted line-through" : "text-navy"}`}
        >
          {formatTime(match.matchDate)}
        </time>
        <div className="min-w-0">
          <Link
            href={`/pertandingan/${match.id}`}
            className="block max-w-sm font-display text-xl leading-tight font-semibold underline-offset-4 hover:underline active:opacity-70"
          >
            {[
              { team: match.homeTeam, goals: score?.home },
              { team: match.awayTeam, goals: score?.away },
            ].map(({ team, goals }) => (
              <span
                key={team.id}
                className="flex items-center justify-between gap-4 py-0.5"
              >
                <TeamLabel team={team} />
                {goals !== undefined ? (
                  <span className="font-bold tabular-nums">{goals}</span>
                ) : null}
              </span>
            ))}
          </Link>
          {showVenue ? (
            <p className="text-sm text-muted">
              {match.venue ?? "Lokasi belum ada"}
            </p>
          ) : null}
          {match.notes ? (
            <p className="text-sm break-words text-muted">
              Catatan: {match.notes}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="col-span-2 flex flex-wrap sm:col-span-1 gap-3 sm:col-start-3">
            {actions}
          </div>
        ) : null}
      </div>
    </li>
  );
}
