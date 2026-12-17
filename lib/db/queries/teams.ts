import { asc, sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { teams } from "@/lib/db/schema";
import type { Team } from "@/lib/types";

type TeamRow = { id: number; name: string; short_name: string; color: string | null };

/** Semua tim, urut nama. */
export async function queryTeams(db: Executor): Promise<Team[]> {
  const { rows } = await db.execute(sql`
    select ${teams.id} as id, ${teams.name} as name, ${teams.shortName} as short_name, ${teams.color} as color
    from ${teams} order by ${asc(teams.name)}
  `);
  return (rows as TeamRow[]).map((row) => ({
    id: Number(row.id),
    name: row.name,
    shortName: row.short_name,
    color: row.color,
  }));
}
