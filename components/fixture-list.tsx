import { MatchCard } from "@/components/match-card";
import { groupByDay } from "@/lib/match-groups";
import type { Match } from "@/lib/types";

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
      {groupByDay(matches).map((day) => (
        <div key={day.label}>
          <h3 className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-navy pb-2">
            <span className="font-semibold">{day.label}</span>
            {day.venue ? (
              <span className="text-sm text-muted">{day.venue}</span>
            ) : null}
          </h3>
          <ul>
            {day.matches.map((match) => (
              <li key={match.id} className="border-b border-line">
                <MatchCard
                  match={match}
                  showDate={false}
                  showVenue={!day.venue}
                  shortNames
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
