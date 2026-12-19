import { cacheLife, cacheTag } from "next/cache";

import { MATCHES_TAG, SERIES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { querySquads } from "@/lib/db/queries/players";
import { queryNextSeries, querySeriesList } from "@/lib/db/queries/series";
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
  return next ? { ...next, teams } : null;
}

export type SeriesAdminData = {
  series: SeriesInfo[];
  teams: Team[];
  players: SquadPlayer[];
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
  return { series, teams, players };
}
