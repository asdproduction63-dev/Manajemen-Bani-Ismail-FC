import { sql } from "drizzle-orm";

import type { Database, Executor } from "@/lib/db/queries/executor";
import {
  players,
  seasons,
  seriesLineup,
  seriesSignups,
  teams,
  users,
} from "@/lib/db/schema";
import { transferPlayer } from "@/lib/db/mutations/transfers";

export type ApproveOutcome =
  | { ok: true; createdPlayer: boolean; transferred: boolean }
  | {
      ok: false;
      reason:
        | "signup_not_found"
        | "team_not_found"
        /** Cadangan butuh akun yang sudah tersambung ke pemain. */
        | "reserve_needs_player"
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
 * Setujui pendaftar: masukkan ke tim (atau cadangan) di susunan series.
 * Akun tanpa pemain dibuatkan pemain baru di tim itu. Pemain dari tim lain
 * dipindah lewat bursa transfer, jadi aturan bursa dan batas pemain berlaku.
 */
export async function approveSignup(
  db: Database,
  input: { seriesId: number; userId: string; teamId: number | null },
  adminId: string | null,
  now = new Date(),
): Promise<ApproveOutcome> {
  const signup = await findSignup(db, input.seriesId, input.userId);
  if (!signup) return { ok: false, reason: "signup_not_found" };

  if (input.teamId === null) {
    if (signup.player_id === null)
      return { ok: false, reason: "reserve_needs_player" };
    await placeInLineup(db, input.seriesId, Number(signup.player_id), null);
    return { ok: true, createdPlayer: false, transferred: false };
  }

  const teamId = input.teamId;
  const team = await db.execute(
    sql`select 1 from ${teams} where ${teams.id} = ${teamId}`,
  );
  if (team.rows.length === 0) return { ok: false, reason: "team_not_found" };

  if (signup.player_id === null) {
    // Pemain baru dibuat bersama tautannya dalam satu transaksi.
    const outcome = await db.transaction(async (tx) => {
      const season = await tx.execute(sql`
        select ${seasons.squadLimit} as squad_limit from ${seasons}
        where ${seasons.status} = 'active' order by ${seasons.startDate} desc limit 1
      `);
      const limit = (
        season.rows[0] as { squad_limit: number | null } | undefined
      )?.squad_limit;
      if (limit != null) {
        const count = await tx.execute(sql`
          select count(*)::int as n from ${players}
          where ${players.teamId} = ${teamId} and ${players.isActive}
        `);
        if (Number((count.rows[0] as { n: number }).n) >= Number(limit))
          return {
            ok: false as const,
            reason: "squad_full" as const,
            limit: Number(limit),
          };
      }
      const inserted = await tx.execute(sql`
        insert into ${players} (team_id, name) values (${teamId}, ${signup.name})
        returning id
      `);
      const playerId = Number((inserted.rows[0] as { id: number }).id);
      await tx.execute(sql`
        update ${users} set player_id = ${playerId}, updated_at = now()
        where id = ${input.userId}
      `);
      await placeInLineup(tx, input.seriesId, playerId, teamId);
      return { ok: true as const, createdPlayer: true, transferred: false };
    });
    return outcome;
  }

  const playerId = Number(signup.player_id);
  let transferred = false;
  if (Number(signup.team_id) !== teamId) {
    const moved = await transferPlayer(
      db,
      { playerId, toTeamId: teamId },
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
  await placeInLineup(db, input.seriesId, playerId, teamId);
  return { ok: true, createdPlayer: false, transferred };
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

/** Tolak pendaftar: hapus pendaftarannya dan keluarkan dari susunan. */
export async function rejectSignup(
  db: Executor,
  seriesId: number,
  userId: string,
): Promise<boolean> {
  if (!(await unapproveSignup(db, seriesId, userId))) return false;
  await db.execute(sql`
    delete from ${seriesSignups} where series_id = ${seriesId} and user_id = ${userId}
  `);
  return true;
}
