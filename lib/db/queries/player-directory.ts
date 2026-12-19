import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { players, users } from "@/lib/db/schema";

export type DirectoryPlayer = {
  id: number;
  teamId: number;
  name: string;
  position: string | null;
  isActive: boolean;
  goals: number;
  assists: number;
  hasAccount: boolean;
};

/** Semua pemain dengan jumlah gol dan assist sepanjang data, untuk halaman admin. */
export async function queryPlayerDirectory(
  db: Executor,
): Promise<DirectoryPlayer[]> {
  const { rows } = await db.execute(sql`
    select p.id, p.team_id, p.name, p.position, p.is_active,
      (select count(*) from match_goals g where g.scorer_id = p.id) as goals,
      (select count(*) from match_goals g where g.assist_id = p.id) as assists,
      exists (select 1 from ${users} u where u.player_id = p.id) as has_account
    from ${players} p
    order by p.name, p.id
  `);
  return (
    rows as {
      id: number;
      team_id: number;
      name: string;
      position: string | null;
      is_active: boolean;
      goals: number | string;
      assists: number | string;
      has_account: boolean;
    }[]
  ).map((row) => ({
    id: Number(row.id),
    teamId: Number(row.team_id),
    name: row.name,
    position: row.position,
    isActive: Boolean(row.is_active),
    goals: Number(row.goals),
    assists: Number(row.assists),
    hasAccount: Boolean(row.has_account),
  }));
}
