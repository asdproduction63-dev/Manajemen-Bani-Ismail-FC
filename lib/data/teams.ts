import { cacheLife, cacheTag } from "next/cache";

import { STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryTeams } from "@/lib/db/queries/teams";
import type { Team } from "@/lib/types";

/** Semua tim, urut nama. */
export async function getTeams(): Promise<Team[]> {
  "use cache";
  // STANDINGS_TAG ikut kedaluwarsa saat data tim berubah.
  cacheTag(STANDINGS_TAG);
  cacheLife("minutes");

  return queryTeams(getDb());
}
