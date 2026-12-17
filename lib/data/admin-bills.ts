import { cacheLife, cacheTag } from "next/cache";

import { BILLS_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryAllBills } from "@/lib/db/queries/bills";
import { queryActivePlayers } from "@/lib/db/queries/players";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import { queryTeams } from "@/lib/db/queries/teams";
import type { AdminBill, Player, Team } from "@/lib/types";

export type AdminBillsData = {
  seasonName: string;
  bills: AdminBill[];
  teams: Team[];
  players: Player[];
};

/** Semua tagihan musim aktif, termasuk yang dibatalkan. */
export async function getAdminBills(): Promise<AdminBillsData | null> {
  "use cache";
  // STANDINGS_TAG ikut kedaluwarsa saat data tim berubah.
  cacheTag(BILLS_TAG, STANDINGS_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await findActiveSeason(db);
  if (!season) return null;

  const [bills, teams, players] = await Promise.all([
    queryAllBills(db, season.id),
    queryTeams(db),
    queryActivePlayers(db),
  ]);
  return { seasonName: season.name, bills, teams, players };
}
