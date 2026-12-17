import { cacheLife, cacheTag } from "next/cache";

import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryUpcomingMatches } from "@/lib/db/queries/matches";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import { queryTeams } from "@/lib/db/queries/teams";
import { statusesFor, type FixtureFilter } from "@/lib/fixture-filter";
import type { Match, Team } from "@/lib/types";

/** Batas aman satu halaman; satu musim liga internal jauh di bawah angka ini. */
const FIXTURE_LIMIT = 200;

export type FixturesData = {
  seasonName: string;
  teams: Team[];
  /** Filter yang benar-benar dipakai: tim yang tidak ada dianggap "semua tim". */
  filter: FixtureFilter;
  matches: Match[];
};

/** Jadwal musim aktif sesuai filter, urut dari yang terdekat. */
export async function getFixtures(
  filter: FixtureFilter,
): Promise<FixturesData | null> {
  "use cache";
  // STANDINGS_TAG ikut kedaluwarsa saat data tim berubah.
  cacheTag(MATCHES_TAG, STANDINGS_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await findActiveSeason(db);
  if (!season) return null;

  const teams = await queryTeams(db);
  const teamId = teams.some((team) => team.id === filter.teamId)
    ? filter.teamId
    : null;

  const matches = await queryUpcomingMatches(db, {
    seasonId: season.id,
    teamId,
    statuses: statusesFor(filter.status),
    limit: FIXTURE_LIMIT,
  });
  return {
    seasonName: season.name,
    teams,
    filter: { ...filter, teamId },
    matches,
  };
}
