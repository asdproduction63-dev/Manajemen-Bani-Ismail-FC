import { MatchCard } from "@/components/match-card";
import { formatLongDay } from "@/lib/format";
import type { Match } from "@/lib/types";

type Day = { label: string; venue: string | null; matches: Match[] };

/**
 * Kelompok per tanggal, mengikuti urutan masukan; lokasi ditulis di judul bila
 * semua laga hari itu sama. Laga di dalam satu tanggal selalu urut jam.
 */
function groupByDay(matches: Match[]): Day[] {
  const days = new Map<string, Match[]>();
  for (const match of matches) {
    const label = formatLongDay(match.matchDate);
    days.set(label, [...(days.get(label) ?? []), match]);
  }
  return [...days].map(([label, dayMatches]) => {
    const venues = new Set(dayMatches.map((match) => match.venue));
    return {
      label,
      venue: venues.size === 1 ? dayMatches[0].venue : null,
      matches: [...dayMatches].sort(
        (a, b) => Date.parse(a.matchDate) - Date.parse(b.matchDate) || a.id - b.id,
      ),
    };
  });
}

/**
 * Daftar laga gaya halaman fixtures/results liga, dikelompokkan per tanggal.
 * Urutan tanggal mengikuti masukan: terdekat dulu untuk jadwal, terbaru dulu untuk hasil.
 */
export function MatchDays({ matches }: { matches: Match[] }) {
  return (
    <div className="space-y-8">
      {groupByDay(matches).map((day) => (
        <section key={day.label} aria-label={day.label}>
          <h2 className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-navy pb-2">
            <span className="font-display text-2xl font-bold text-navy">
              {day.label}
            </span>
            {day.venue ? <span className="text-muted">{day.venue}</span> : null}
          </h2>
          <ul>
            {day.matches.map((match) => (
              <li key={match.id} className="border-b border-line">
                <MatchCard
                  match={match}
                  showDate={false}
                  showVenue={!day.venue}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
