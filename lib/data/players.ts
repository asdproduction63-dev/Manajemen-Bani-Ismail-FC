import { cacheLife, cacheTag } from "next/cache";

import { SERIES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryKeeperStats, queryPlayerStats } from "@/lib/db/queries/players";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import type { KeeperStat, PlayerStat } from "@/lib/types";

/** Statistik pemain musim aktif, atau null bila belum ada musim aktif. */
export async function getPlayerStats(): Promise<PlayerStat[] | null> {
  "use cache";
  // Gol tercatat bersama skor, yang juga mengedarkan ulang klasemen.
  cacheTag(STANDINGS_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await findActiveSeason(db);
  if (!season) return null;
  return queryPlayerStats(db, season.id);
}

/** Clean sheet kiper musim aktif, atau null bila belum ada musim aktif. */
export async function getKeeperStats(): Promise<KeeperStat[] | null> {
  "use cache";
  // Berubah saat skor disimpan atau tanda GK di susunan series diubah.
  cacheTag(STANDINGS_TAG, SERIES_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await findActiveSeason(db);
  if (!season) return null;
  return queryKeeperStats(db, season.id);
}
