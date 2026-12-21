import { sql } from "drizzle-orm";

import { removeFromSeriesBill } from "@/lib/db/mutations/series-bill";
import type { Database, Executor } from "@/lib/db/queries/executor";
import {
  players,
  seriesLineup,
  seriesSignups,
  teams,
  users,
} from "@/lib/db/schema";
import { assignTeam } from "@/lib/db/mutations/players";
import { transferPlayer } from "@/lib/db/mutations/transfers";

export type ApproveOutcome =
  | { ok: true; createdPlayer: boolean; transferred: boolean }
  | {
      ok: false;
      reason:
        | "signup_not_found"
        | "team_not_found"
        /** Cadangan hanya untuk pemain yang belum punya tim liga. */
        | "reserve_has_team"
        | "window_closed";
    }
  | { ok: false; reason: "squad_full"; limit: number };

type Signup = {
  name: string;
  player_id: number | null;
  team_id: number | null;
};

async function findSignup(db: Executor, seriesId: number, userId: string) {
  const { rows } = await db.execute(sql`
    select u.name, u.player_id, p.team_id
    from ${seriesSignups} s
    join ${users} u on u.id = s.user_id
    left join ${players} p on p.id = u.player_id
    where s.series_id = ${seriesId} and s.user_id = ${userId}
  `);
  return rows[0] as Signup | undefined;
}

async function placeInLineup(
  db: Executor,
  seriesId: number,
  playerId: number,
  teamId: number | null,
) {
  const updated = await db.execute(sql`
    update ${seriesLineup} set team_id = ${teamId}
    where series_id = ${seriesId} and player_id = ${playerId}
    returning id
  `);
  if (updated.rows.length > 0) return;
  await db.execute(sql`
    insert into ${seriesLineup} (series_id, team_id, player_id, role, is_keeper)
    values (${seriesId}, ${teamId}, ${playerId}, 'player', false)
  `);
}

/**
 * Setujui pendaftar: masukkan ke tim liga atau cadangan di susunan series.
 * Akun tanpa pemain dibuatkan pemain umum lebih dulu. Pemain umum yang masuk
 * tim liga memakai batas pemain musim; pemain dari tim lain dipindah lewat
 * bursa transfer. Cadangan hanya untuk pemain yang belum punya tim liga.
 */
export async function approveSignup(
  db: Database,
  input: { seriesId: number; userId: string; teamId: number | null },
  adminId: string | null,
  now = new Date(),
): Promise<ApproveOutcome> {
  const signup = await findSignup(db, input.seriesId, input.userId);
  if (!signup) return { ok: false, reason: "signup_not_found" };
  const currentTeam = signup.team_id === null ? null : Number(signup.team_id);
  if (input.teamId === null && currentTeam !== null)
    return { ok: false, reason: "reserve_has_team" };
  if (input.teamId !== null) {
    const team = await db.execute(
      sql`select 1 from ${teams} where ${teams.id} = ${input.teamId}`,
    );
    if (team.rows.length === 0) return { ok: false, reason: "team_not_found" };
  }

  let playerId = signup.player_id === null ? null : Number(signup.player_id);
  const createdPlayer = playerId === null;
  if (playerId === null) {
    playerId = await db.transaction(async (tx) => {
      const inserted = await tx.execute(sql`
        insert into ${players} (name) values (${signup.name}) returning id
      `);
      const id = Number((inserted.rows[0] as { id: number }).id);
      await tx.execute(sql`
        update ${users} set player_id = ${id}, updated_at = now()
        where id = ${input.userId}
      `);
      return id;
    });
  }

  let transferred = false;
  if (input.teamId !== null && currentTeam === null) {
    const assigned = await assignTeam(db, playerId, input.teamId);
    if (!assigned.ok)
      return assigned.reason === "squad_full"
        ? { ok: false, reason: "squad_full", limit: assigned.limit }
        : { ok: false, reason: "team_not_found" };
  } else if (input.teamId !== null && currentTeam !== input.teamId) {
    const moved = await transferPlayer(
      db,
      { playerId, toTeamId: input.teamId },
      adminId,
      now,
    );
    if (!moved.ok) {
      if (moved.reason === "squad_full")
        return { ok: false, reason: "squad_full", limit: moved.limit };
      if (moved.reason === "window_closed")
        return { ok: false, reason: "window_closed" };
      return { ok: false, reason: "team_not_found" };
    }
    transferred = true;
  }
  await placeInLineup(db, input.seriesId, playerId, input.teamId);
  return { ok: true, createdPlayer, transferred };
}

/** Kembalikan pendaftar ke daftar tunggu: keluarkan dari susunan series. */
export async function unapproveSignup(
  db: Executor,
  seriesId: number,
  userId: string,
): Promise<boolean> {
  const signup = await findSignup(db, seriesId, userId);
  if (!signup) return false;
  if (signup.player_id !== null)
    await db.execute(sql`
      delete from ${seriesLineup}
      where series_id = ${seriesId} and player_id = ${Number(signup.player_id)}
    `);
  return true;
}

/**
 * Tolak pendaftar: hapus pendaftarannya, keluarkan dari susunan, dan dari
 * tagihan HTM series bila belum bayar.
 */
export async function rejectSignup(
  db: Executor,
  seriesId: number,
  userId: string,
): Promise<boolean> {
  if (!(await unapproveSignup(db, seriesId, userId))) return false;
  await db.execute(sql`
    delete from ${seriesSignups} where series_id = ${seriesId} and user_id = ${userId}
  `);
  await removeFromSeriesBill(db, seriesId, userId);
  return true;
}
