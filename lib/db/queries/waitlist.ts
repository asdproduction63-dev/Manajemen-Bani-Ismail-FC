import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { players, seriesLineup, seriesSignups, users } from "@/lib/db/schema";

export type WaitlistStatus = "waiting" | "approved" | "reserve";

export type WaitlistEntry = {
  userId: string;
  /** Nama akun (nama panggilan). */
  accountName: string;
  username: string;
  playerId: number | null;
  playerName: string | null;
  /** Tim pemain saat ini, bila akunnya tersambung ke pemain. */
  currentTeamId: number | null;
  /** Tim di susunan series ini; null bila menunggu atau cadangan. */
  assignedTeamId: number | null;
  status: WaitlistStatus;
  signedUpAt: string;
};

type Row = {
  user_id: string;
  account_name: string;
  username: string;
  player_id: number | null;
  player_name: string | null;
  current_team_id: number | null;
  in_lineup: boolean;
  lineup_team_id: number | null;
  created_at: Date | string;
};

/**
 * Pendaftar satu series beserta statusnya. Disetujui berarti pemainnya sudah
 * ada di susunan series; cadangan berarti ada di susunan tanpa tim.
 */
export async function queryWaitlist(
  db: Executor,
  seriesId: number,
): Promise<WaitlistEntry[]> {
  const { rows } = await db.execute(sql`
    select s.user_id, u.name as account_name, u.username, u.player_id,
      p.name as player_name, p.team_id as current_team_id,
      (l.id is not null) as in_lineup, l.team_id as lineup_team_id, s.created_at
    from ${seriesSignups} s
    join ${users} u on u.id = s.user_id
    left join ${players} p on p.id = u.player_id
    left join ${seriesLineup} l
      on l.series_id = s.series_id and l.player_id = u.player_id
    where s.series_id = ${seriesId}
    order by s.created_at, s.id
  `);
  return (rows as Row[]).map((row) => ({
    userId: row.user_id,
    accountName: row.account_name,
    username: row.username,
    playerId: row.player_id === null ? null : Number(row.player_id),
    playerName: row.player_name,
    currentTeamId:
      row.current_team_id === null ? null : Number(row.current_team_id),
    assignedTeamId:
      row.lineup_team_id === null ? null : Number(row.lineup_team_id),
    status: !row.in_lineup
      ? "waiting"
      : row.lineup_team_id === null
        ? "reserve"
        : "approved",
    signedUpAt: new Date(row.created_at).toISOString(),
  }));
}

/** Jumlah orang di susunan series per tim (kunci 0 untuk cadangan). */
export async function queryLineupCounts(
  db: Executor,
  seriesId: number,
): Promise<Record<number, number>> {
  const { rows } = await db.execute(sql`
    select coalesce(team_id, 0) as team_id, count(*)::int as n
    from ${seriesLineup} where series_id = ${seriesId}
    group by coalesce(team_id, 0)
  `);
  return Object.fromEntries(
    (rows as { team_id: number; n: number }[]).map((row) => [
      Number(row.team_id),
      Number(row.n),
    ]),
  );
}
