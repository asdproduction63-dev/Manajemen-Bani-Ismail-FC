import { cacheLife, cacheTag } from "next/cache";

import { STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import { queryStandings } from "@/lib/db/queries/standings";
import type { StandingRow } from "@/lib/types";

export type StandingsData = { seasonName: string; standings: StandingRow[] };

/** Klasemen musim aktif, atau null bila belum ada musim aktif. */
export async function getStandings(): Promise<StandingsData | null> {
  "use cache";
  cacheTag(STANDINGS_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await findActiveSeason(db);
  if (!season) return null;

  return { seasonName: season.name, standings: await queryStandings(db, season.id) };
}
