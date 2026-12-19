import { sql } from "drizzle-orm";

import type { Database, Executor } from "@/lib/db/queries/executor";
import { squadColumns, toSquadPlayer } from "@/lib/db/queries/players";
import { players, seasons, teams } from "@/lib/db/schema";
import type { PlayerInput } from "@/lib/player-form";
import type { SquadPlayer } from "@/lib/types";

/** Pemain umum: tim liga boleh kosong. */
export type GeneralPlayer = Omit<SquadPlayer, "teamId"> & {
  teamId: number | null;
};

export type PlayerOutcome =
  { ok: true; player: GeneralPlayer } | { ok: false; reason: "not_found" };

type Row = Parameters<typeof toSquadPlayer>[0];

const toGeneralPlayer = (row: Row): GeneralPlayer => ({
  ...toSquadPlayer(row),
  teamId: row.team_id === null ? null : Number(row.team_id),
});

/** Tambah pemain, ke tim liga atau tanpa tim; gagal bila timnya tidak ada. */
export async function insertPlayer(
  db: Executor,
  teamId: number | null,
  input: PlayerInput,
): Promise<PlayerOutcome> {
  const { rows } = await db.execute(sql`
    insert into ${players} (team_id, name, jersey_number, is_active)
    select ${teamId}, ${input.name}, ${input.jerseyNumber}, ${input.isActive}
    where ${teamId === null ? sql`true` : sql`exists (select 1 from ${teams} where ${teams.id} = ${teamId})`}
    returning ${squadColumns}
  `);
  return rows.length > 0
    ? { ok: true, player: toGeneralPlayer(rows[0] as Row) }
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
    ? { ok: true, player: toGeneralPlayer(rows[0] as Row) }
    : { ok: false, reason: "not_found" };
}

export type AssignTeamOutcome =
  | { ok: true }
  | { ok: false; reason: "not_found" | "team_not_found" | "has_team" }
  | { ok: false; reason: "squad_full"; limit: number };

/**
 * Masukkan pemain umum (belum punya tim) ke tim liga untuk pertama kali.
 * Batas pemain musim aktif berlaku; pindah antartim tetap lewat bursa transfer.
 */
export async function assignTeam(
  db: Database,
  playerId: number,
  teamId: number,
): Promise<AssignTeamOutcome> {
  return db.transaction(async (tx) => {
    const found = await tx.execute(sql`
      select team_id, is_active from ${players} where id = ${playerId} for update
    `);
    const player = found.rows[0] as
      | { team_id: number | null; is_active: boolean }
      | undefined;
    if (!player) return { ok: false, reason: "not_found" };
    if (player.team_id !== null) return { ok: false, reason: "has_team" };
    const team = await tx.execute(
      sql`select id from ${teams} where id = ${teamId} for update`,
    );
    if (team.rows.length === 0) return { ok: false, reason: "team_not_found" };
    const season = await tx.execute(sql`
      select squad_limit from ${seasons} where status = 'active'
      order by start_date desc limit 1
    `);
    const limit = (season.rows[0] as { squad_limit: number | null } | undefined)
      ?.squad_limit;
    if (limit != null && player.is_active) {
      const count = await tx.execute(sql`
        select count(*)::int as n from ${players}
        where team_id = ${teamId} and is_active
      `);
      if (Number((count.rows[0] as { n: number }).n) >= Number(limit))
        return { ok: false, reason: "squad_full", limit: Number(limit) };
    }
    await tx.execute(
      sql`update ${players} set team_id = ${teamId} where id = ${playerId}`,
    );
    return { ok: true };
  });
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
