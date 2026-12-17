import { cacheLife, cacheTag } from "next/cache";

import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import {
  queryFeaturedMatch,
  queryRecentResults,
  queryUpcomingMatches,
} from "@/lib/db/queries/matches";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import { queryStandings } from "@/lib/db/queries/standings";
import type { HomeData } from "@/lib/types";

/**
 * Data beranda untuk musim aktif, atau null bila belum ada musim aktif.
 * Cache-nya kedaluwarsa begitu admin menyimpan hasil laga (lihat lib/league/save-result.ts).
 */
export async function getHomeData(): Promise<HomeData | null> {
  "use cache";
  cacheTag(STANDINGS_TAG, MATCHES_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await findActiveSeason(db);
  if (!season) return null;

  const [featured, standings, upcoming, results] = await Promise.all([
    queryFeaturedMatch(db, { seasonId: season.id }),
    queryStandings(db, season.id),
    queryUpcomingMatches(db, { seasonId: season.id, limit: 5 }),
    queryRecentResults(db, { seasonId: season.id, limit: 7 }),
  ]);

  return { seasonName: season.name, featured, standings, upcoming, results };
}
