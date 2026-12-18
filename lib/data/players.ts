import { cacheLife, cacheTag } from "next/cache";

import { STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryPlayerStats } from "@/lib/db/queries/players";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import type { PlayerStat } from "@/lib/types";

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
