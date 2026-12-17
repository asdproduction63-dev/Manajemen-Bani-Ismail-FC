import { sql, type SQL } from "drizzle-orm";

import { isUniqueViolation } from "@/lib/db/errors";
import type { Executor } from "@/lib/db/queries/executor";
import {
  teamColumns,
  toTeam,
  type TeamRow,
} from "@/lib/db/queries/teams";
import { teams } from "@/lib/db/schema";
import type { Team } from "@/lib/types";

export type TeamInput = Omit<Team, "id">;

export type TeamOutcome =
  | { ok: true; team: Team }
  | { ok: false; reason: "duplicate" | "not_found" };

/** Nama yang bentrok saat dua admin menyimpan bersamaan ditangkap constraint. */
async function save(db: Executor, query: SQL): Promise<TeamOutcome> {
  try {
    const { rows } = await db.execute(query);
    return rows.length > 0
      ? { ok: true, team: toTeam(rows[0] as TeamRow) }
      : { ok: false, reason: "not_found" };
  } catch (error) {
    if (isUniqueViolation(error, "teams_name_unique"))
      return { ok: false, reason: "duplicate" };
    throw error;
  }
}

export const insertTeam = (db: Executor, input: TeamInput) =>
  save(
    db,
    sql`
      insert into ${teams} (name, short_name, color)
      values (${input.name}, ${input.shortName}, ${input.color})
      returning ${teamColumns}
    `,
  );

export const updateTeam = (db: Executor, id: number, input: TeamInput) =>
  save(
    db,
    sql`
      update ${teams}
      set name = ${input.name}, short_name = ${input.shortName}, color = ${input.color}
      where ${teams.id} = ${id}
      returning ${teamColumns}
    `,
  );
