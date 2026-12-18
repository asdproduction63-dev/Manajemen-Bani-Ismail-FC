import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { squadColumns, toSquadPlayer } from "@/lib/db/queries/players";
import { players, teams } from "@/lib/db/schema";
import type { PlayerInput } from "@/lib/player-form";
import type { SquadPlayer } from "@/lib/types";

export type PlayerOutcome =
  { ok: true; player: SquadPlayer } | { ok: false; reason: "not_found" };

type Row = Parameters<typeof toSquadPlayer>[0];

/** Tambah pemain ke tim; gagal bila timnya tidak ada. */
export async function insertPlayer(
  db: Executor,
  teamId: number,
  input: PlayerInput,
): Promise<PlayerOutcome> {
  const { rows } = await db.execute(sql`
    insert into ${players} (team_id, name, jersey_number, is_active)
    select ${teamId}, ${input.name}, ${input.jerseyNumber}, ${input.isActive}
    where exists (select 1 from ${teams} where ${teams.id} = ${teamId})
    returning ${squadColumns}
  `);
  return rows.length > 0
    ? { ok: true, player: toSquadPlayer(rows[0] as Row) }
    : { ok: false, reason: "not_found" };
}

/** Ubah nama, nomor punggung, atau status pemain. Timnya tetap. */
export async function updatePlayer(
  db: Executor,
  id: number,
  input: PlayerInput,
): Promise<PlayerOutcome> {
  const { rows } = await db.execute(sql`
    update ${players}
    set name = ${input.name}, jersey_number = ${input.jerseyNumber},
      is_active = ${input.isActive}
    where ${players.id} = ${id}
    returning ${squadColumns}
  `);
  return rows.length > 0
    ? { ok: true, player: toSquadPlayer(rows[0] as Row) }
    : { ok: false, reason: "not_found" };
}
