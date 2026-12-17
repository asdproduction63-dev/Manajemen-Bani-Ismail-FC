import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { players, teams } from "@/lib/db/schema";
import type { Player } from "@/lib/types";

type PlayerRow = {
  id: number;
  name: string;
  team_id: number;
  team_name: string;
  team_short_name: string;
  team_color: string | null;
};

/** Pemain aktif semua tim, urut tim lalu nama. */
export async function queryActivePlayers(db: Executor): Promise<Player[]> {
  const { rows } = await db.execute(sql`
    select p.id, p.name, t.id as team_id, t.name as team_name,
      t.short_name as team_short_name, t.color as team_color
    from ${players} p
    join ${teams} t on t.id = p.team_id
    where p.is_active
    order by t.name asc, p.name asc, p.id asc
  `);
  return (rows as PlayerRow[]).map((row) => ({
    id: Number(row.id),
    name: row.name,
    team: {
      id: Number(row.team_id),
      name: row.team_name,
      shortName: row.team_short_name,
      color: row.team_color,
    },
  }));
}
