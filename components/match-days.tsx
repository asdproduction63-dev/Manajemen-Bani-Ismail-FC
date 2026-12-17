import { MatchCard } from "@/components/match-card";
import { groupByDay } from "@/lib/match-groups";
import type { Match } from "@/lib/types";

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
