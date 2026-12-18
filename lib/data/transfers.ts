import { cacheLife, cacheTag } from "next/cache";

import { STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { querySquads } from "@/lib/db/queries/players";
import { queryTeams } from "@/lib/db/queries/teams";
import {
  queryActiveSeasonRules,
  queryTransfers,
  type SeasonRules,
} from "@/lib/db/queries/transfers";
import type { Transfer } from "@/lib/transfers";
import type { SquadPlayer, Team } from "@/lib/types";

export type TransferBoard = {
  season: SeasonRules;
  teams: Team[];
  players: SquadPlayer[];
  /** Pindah tim musim ini, terbaru lebih dulu. */
  transfers: Transfer[];
};

/** Bahan halaman bursa transfer, atau null bila belum ada musim aktif. */
export async function getTransferBoard(): Promise<TransferBoard | null> {
  "use cache";
  // Pindah tim mengubah susunan tim, jadi ikut kedaluwarsa bersama klasemen.
  cacheTag(STANDINGS_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await queryActiveSeasonRules(db);
  if (!season) return null;
  const [teams, players, transfers] = await Promise.all([
    queryTeams(db),
    querySquads(db),
    queryTransfers(db, season.id),
  ]);
  return { season, teams, players, transfers };
}
