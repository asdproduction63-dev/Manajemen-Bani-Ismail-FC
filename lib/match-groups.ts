import { formatLongDay } from "@/lib/format";
import type { Match } from "@/lib/types";

export type MatchDay<T extends Match = Match> = {
  label: string;
  venue: string | null;
  matches: T[];
};

/**
 * Kelompok per tanggal, mengikuti urutan masukan; lokasi ditulis di judul bila
 * semua laga hari itu sama. Laga di dalam satu tanggal selalu urut jam.
 */
export function groupByDay<T extends Match>(matches: T[]): MatchDay<T>[] {
  const days = new Map<string, T[]>();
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
        (a, b) =>
          Date.parse(a.matchDate) - Date.parse(b.matchDate) || a.id - b.id,
      ),
    };
  });
}

export type AdminMatchGroup<T extends Match = Match> = {
  key: "waiting" | "live" | "upcoming" | "finished" | "cancelled";
  label: string;
  matches: T[];
};

/**
 * Laga menurut pekerjaan admin: yang sudah lewat jam mulai tapi belum ada
 * hasilnya didahulukan dari jadwal. Kelompok kosong tidak ikut.
 */
export function groupForAdmin<T extends Match>(
  matches: T[],
  now: Date,
): AdminMatchGroup<T>[] {
  const byDate = (a: Match, b: Match) =>
    Date.parse(a.matchDate) - Date.parse(b.matchDate) || a.id - b.id;
  const pick = (test: (match: T) => boolean) =>
    matches.filter(test).sort(byDate);
  const started = (match: Match) =>
    Date.parse(match.matchDate) <= now.getTime();

  const groups: AdminMatchGroup<T>[] = [
    {
      key: "live",
      label: "Sedang berlangsung",
      matches: pick(({ status }) => status === "live"),
    },
    {
      key: "waiting",
      label: "Menunggu hasil",
      matches: pick((match) => match.status === "scheduled" && started(match)),
    },
    {
      key: "upcoming",
      label: "Akan datang",
      matches: pick((match) => match.status === "scheduled" && !started(match)),
    },
    {
      key: "finished",
      label: "Selesai",
      matches: pick(({ status }) => status === "finished").reverse(),
    },
    {
      key: "cancelled",
      label: "Dibatalkan",
      matches: pick(({ status }) => status === "cancelled").reverse(),
    },
  ];
  return groups.filter((group) => group.matches.length > 0);
}
