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

export type DeletePlayerOutcome =
  | "deleted"
  | "not_found"
  /** Masih tercatat sebagai pencetak gol atau pemberi assist. */
  | "has_goals"
  /** Masih punya bagian tagihan patungan. */
  | "has_bills";

/**
 * Hapus pemain permanen. Riwayat transfer dan susunan series ikut terhapus,
 * akun yang mengakuinya dilepas. Pemain dengan gol, assist, atau tagihan
 * ditolak supaya klasemen dan catatan uang tetap utuh.
 */
export async function deletePlayer(
  db: Executor,
  id: number,
): Promise<DeletePlayerOutcome> {
  const { rows } = await db.execute(sql`
    select
      exists (select 1 from ${players} where ${players.id} = ${id}) as found,
      exists (select 1 from match_goals where scorer_id = ${id} or assist_id = ${id}) as has_goals,
      exists (select 1 from bill_shares where player_id = ${id}) as has_bills
  `);
  const check = rows[0] as {
    found: boolean;
    has_goals: boolean;
    has_bills: boolean;
  };
  if (!check.found) return "not_found";
  if (check.has_goals) return "has_goals";
  if (check.has_bills) return "has_bills";
  const deleted = await db.execute(
    sql`delete from ${players} where ${players.id} = ${id} returning ${players.id}`,
  );
  return deleted.rows.length > 0 ? "deleted" : "not_found";
}
