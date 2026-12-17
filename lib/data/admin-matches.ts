import { cacheLife, cacheTag } from "next/cache";

import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryAdminMatches } from "@/lib/db/queries/matches";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import { queryTeams } from "@/lib/db/queries/teams";
import type { AdminMatch, Team } from "@/lib/types";

export type AdminMatchesData = {
  seasonName: string;
  teams: Team[];
  matches: AdminMatch[];
};

/** Semua laga musim aktif, apa pun statusnya. */
export async function getAdminMatches(): Promise<AdminMatchesData | null> {
  "use cache";
  // STANDINGS_TAG ikut kedaluwarsa saat data tim berubah.
  cacheTag(MATCHES_TAG, STANDINGS_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await findActiveSeason(db);
  if (!season) return null;

  const [teams, matches] = await Promise.all([
    queryTeams(db),
    queryAdminMatches(db, season.id),
  ]);
  return { seasonName: season.name, teams, matches };
}
