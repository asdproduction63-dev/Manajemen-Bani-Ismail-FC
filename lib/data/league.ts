import { cacheLife, cacheTag } from "next/cache";

import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import {
  queryMatchById,
  queryMatchContext,
  queryMeetings,
  queryRecentResults,
  queryUpcomingMatches,
} from "@/lib/db/queries/matches";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import { queryStandings } from "@/lib/db/queries/standings";
import { parseId } from "@/lib/id";
import { countTeamOwnGoals, queryMatchGoals } from "@/lib/db/queries/players";
import type { Match, MatchDetail, TeamProfile } from "@/lib/types";

/** Batas daftar laga per tim; satu musim liga internal jauh di bawah angka ini. */
const TEAM_MATCH_LIMIT = 50;

export async function getMatch(id: string): Promise<Match | null> {
  const matchId = parseId(id);
  return matchId ? getMatchCached(matchId) : null;
}

async function getMatchCached(matchId: number) {
  "use cache";
  cacheTag(MATCHES_TAG);
  cacheLife("minutes");

  return queryMatchById(getDb(), matchId);
}

/** Batas pertemuan dua tim; satu musim berisi beberapa series round robin. */
const MEETING_LIMIT = 20;

/** Laga beserta musim, catatan panitia, dan pertemuan lain kedua tim. */
export async function getMatchDetail(id: string): Promise<MatchDetail | null> {
  const matchId = parseId(id);
  return matchId ? getMatchDetailCached(matchId) : null;
}

async function getMatchDetailCached(
  matchId: number,
): Promise<MatchDetail | null> {
  "use cache";
  // STANDINGS_TAG ikut kedaluwarsa saat nama pemain berubah.
  cacheTag(MATCHES_TAG, STANDINGS_TAG);
  cacheLife("minutes");

  const db = getDb();
  const [match, context, goals] = await Promise.all([
    queryMatchById(db, matchId),
    queryMatchContext(db, matchId),
    queryMatchGoals(db, { matchId }),
  ]);
  if (!match || !context) return null;

  const meetings = await queryMeetings(db, {
    seasonId: context.seasonId,
    teamIds: [match.homeTeam.id, match.awayTeam.id],
    excludeId: match.id,
    limit: MEETING_LIMIT,
  });
  return {
    match,
    seasonName: context.seasonName,
    notes: context.notes,
    meetings,
    goals,
  };
}

/** Statistik tim di musim aktif; null bila tim atau musim aktif tidak ada. */
export async function getTeamProfile(id: string): Promise<TeamProfile | null> {
  const teamId = parseId(id);
  return teamId ? getTeamProfileCached(teamId) : null;
}

async function getTeamProfileCached(teamId: number) {
  "use cache";
  cacheTag(STANDINGS_TAG, MATCHES_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await findActiveSeason(db);
  if (!season) return null;

  const standing = (await queryStandings(db, season.id)).find(
    (row) => row.team.id === teamId,
  );
  if (!standing) return null;

  const options = { seasonId: season.id, teamId, limit: TEAM_MATCH_LIMIT };
  const [upcoming, results, ownGoals] = await Promise.all([
    queryUpcomingMatches(db, options),
    queryRecentResults(db, options),
    countTeamOwnGoals(db, season.id, teamId),
  ]);
  return { standing, ownGoals, upcoming, results };
}
