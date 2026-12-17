import Link from "next/link";
import { TeamLabel } from "@/components/team-label";
import { formatDay, formatTime } from "@/lib/format";
import type { Match } from "@/lib/types";

function groupByDay(matches: Match[]) {
  const days = new Map<string, Match[]>();
  for (const match of matches) {
    const day = formatDay(match.matchDate);
    days.set(day, [...(days.get(day) ?? []), match]);
  }
  return [...days];
}

const DEFAULT_EMPTY =
  "Belum ada jadwal baru. Pertandingan muncul di sini setelah admin menambahkannya.";

export function FixtureList({
  matches,
  emptyText = DEFAULT_EMPTY,
}: {
  matches: Match[];
  emptyText?: string;
}) {
  if (matches.length === 0) {
    return <p className="border-y border-line py-6 text-muted">{emptyText}</p>;
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-1">
      {groupByDay(matches).map(([day, dayMatches]) => (
        <div key={day}>
          <h3 className="border-b-2 border-navy pb-2 font-semibold">{day}</h3>
          <ul>
            {dayMatches.map((match) => (
              <li key={match.id} className="border-b border-line">
                <Link
                  href={`/pertandingan/${match.id}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3 underline-offset-4 hover:bg-tint hover:underline active:bg-line"
                >
                  <div className="space-y-1 font-display text-xl font-semibold leading-tight">
                    <TeamLabel team={match.homeTeam} />
                    <span className="sr-only">melawan</span>
                    <TeamLabel team={match.awayTeam} />
                  </div>
                  <p className="text-right">
                    <time
                      dateTime={match.matchDate}
                      className="block font-display text-2xl font-bold leading-tight tabular-nums text-navy"
                    >
                      {formatTime(match.matchDate)}
                    </time>
                    <span className="text-sm text-muted">
                      {match.venue ?? "Lokasi belum ada"}
                    </span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="text-sm text-muted sm:col-span-full">
        Tim kandang ditulis di atas.
      </p>
    </div>
  );
}
