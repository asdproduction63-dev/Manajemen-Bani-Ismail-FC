import { cacheLife, cacheTag } from "next/cache";

import { MATCHES_TAG, SERIES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { querySquads } from "@/lib/db/queries/players";
import { queryNextSeries, querySeriesList } from "@/lib/db/queries/series";
import { querySignups, type Signup } from "@/lib/db/queries/signups";
import { queryTeams } from "@/lib/db/queries/teams";
import type { SeriesBoard, SeriesInfo } from "@/lib/series";
import type { SquadPlayer, Team } from "@/lib/types";

/** Series terdekat mulai `today` (YYYY-MM-DD, WIB), atau null. */
export async function getNextSeries(
  today: string,
): Promise<SeriesBoard | null> {
  "use cache";
  // Nama pemain dan jam laga ikut tampil, jadi ikut kedaluwarsa bersama keduanya.
  cacheTag(SERIES_TAG, STANDINGS_TAG, MATCHES_TAG);
  cacheLife("minutes");

  const db = getDb();
  const [next, teams] = await Promise.all([
    queryNextSeries(db, today),
    queryTeams(db),
  ]);
  if (!next) return null;
  const signups = await querySignups(db, next.series.id);
  return { ...next, teams, signups: signups.map(({ name }) => name) };
}

export type SeriesAdminData = {
  series: SeriesInfo[];
  teams: Team[];
  players: SquadPlayer[];
  /** Yang mendaftar ikut, per id series. */
  signups: Record<number, Signup[]>;
};

/** Bahan halaman admin series. */
export async function getSeriesAdminData(): Promise<SeriesAdminData> {
  "use cache";
  cacheTag(SERIES_TAG, STANDINGS_TAG);
  cacheLife("minutes");

  const db = getDb();
  const [series, teams, players] = await Promise.all([
    querySeriesList(db),
    queryTeams(db),
    querySquads(db),
  ]);
  const lists = await Promise.all(series.map(({ id }) => querySignups(db, id)));
  const signups = Object.fromEntries(
    series.map(({ id }, index) => [id, lists[index]]),
  );
  return { series, teams, players, signups };
}
