import { cacheLife, cacheTag } from "next/cache";

import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryAdminMatches } from "@/lib/db/queries/matches";
import { queryMatchGoals, querySquads } from "@/lib/db/queries/players";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import { queryTransfers } from "@/lib/db/queries/transfers";
import { queryTeams } from "@/lib/db/queries/teams";
import type { Transfer } from "@/lib/transfers";
import type { AdminMatch, MatchGoal, SquadPlayer, Team } from "@/lib/types";

export type AdminMatchesData = {
  seasonName: string;
  teams: Team[];
  matches: AdminMatch[];
  /** Semua pemain, untuk memilih pencetak gol. */
  players: SquadPlayer[];
  /** Gol yang sudah tercatat di laga musim ini. */
  goals: MatchGoal[];
  /** Riwayat pindah tim, untuk mencari tim pemain pada tanggal laga. */
  transfers: Transfer[];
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

  const [teams, matches, players, goals, transfers] = await Promise.all([
    queryTeams(db),
    queryAdminMatches(db, season.id),
    querySquads(db),
    queryMatchGoals(db, { seasonId: season.id }),
    queryTransfers(db),
  ]);
  return { seasonName: season.name, teams, matches, players, goals, transfers };
}
