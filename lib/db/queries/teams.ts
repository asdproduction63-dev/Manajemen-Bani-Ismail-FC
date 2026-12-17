import { asc, sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { teams } from "@/lib/db/schema";
import type { Team } from "@/lib/types";

export type TeamRow = {
  id: number;
  name: string;
  short_name: string;
  color: string | null;
};

export const teamColumns = sql`${teams.id} as id, ${teams.name} as name,
  ${teams.shortName} as short_name, ${teams.color} as color`;

export const toTeam = (row: TeamRow): Team => ({
  id: Number(row.id),
  name: row.name,
  shortName: row.short_name,
  color: row.color,
});

/** Semua tim, urut nama. */
export async function queryTeams(db: Executor): Promise<Team[]> {
  const { rows } = await db.execute(
    sql`select ${teamColumns} from ${teams} order by ${asc(teams.name)}`,
  );
  return (rows as TeamRow[]).map(toTeam);
}
