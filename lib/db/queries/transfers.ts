import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import {
  matches,
  players,
  playerTransfers,
  seasons,
  teams,
} from "@/lib/db/schema";
import type { Transfer, TransferWindow } from "@/lib/transfers";

const iso = (value: unknown) =>
  value instanceof Date
    ? value.toISOString()
    : new Date(String(value)).toISOString();

/**
 * Keadaan bursa transfer pada `now`. Laga dikelompokkan per tanggal WIB; satu
 * tanggal adalah satu series.
 */
export async function queryTransferWindow(
  db: Executor,
  now: Date,
): Promise<TransferWindow> {
  const at = now.toISOString();
  const { rows } = await db.execute(sql`
    with days as (
      select min(${matches.matchDate}) as starts_at,
        bool_and(${matches.status} in ('finished', 'cancelled')) as done
      from ${matches}
      group by (${matches.matchDate} at time zone 'Asia/Jakarta')::date
    )
    select
      exists (select 1 from days where starts_at <= ${at}::timestamptz and not done) as busy,
      (select min(starts_at) from days where starts_at > ${at}::timestamptz) as next_start
  `);
  const row = rows[0] as { busy: boolean; next_start: unknown };
  return {
    open: !row.busy,
    closesAt: row.next_start == null ? null : iso(row.next_start),
  };
}

type TransferRow = {
  id: number;
  player_id: number;
  player_name: string;
  from_id: number;
  from_name: string;
  from_short_name: string;
  from_color: string | null;
  to_id: number;
  to_name: string;
  to_short_name: string;
  to_color: string | null;
  transferred_at: unknown;
};

/** Riwayat pindah tim, terbaru lebih dulu. Tanpa `seasonId`: semua musim. */
export async function queryTransfers(
  db: Executor,
  seasonId: number | null = null,
): Promise<Transfer[]> {
  const where = seasonId === null ? sql`true` : sql`x.season_id = ${seasonId}`;
  const { rows } = await db.execute(sql`
    select x.id, p.id as player_id, p.name as player_name,
      f.id as from_id, f.name as from_name, f.short_name as from_short_name,
      f.color as from_color,
      t.id as to_id, t.name as to_name, t.short_name as to_short_name,
      t.color as to_color, x.transferred_at
    from ${playerTransfers} x
    join ${players} p on p.id = x.player_id
    join ${teams} f on f.id = x.from_team_id
    join ${teams} t on t.id = x.to_team_id
    where ${where}
    order by x.transferred_at desc, x.id desc
  `);
  return (rows as TransferRow[]).map((row) => ({
    id: Number(row.id),
    playerId: Number(row.player_id),
    playerName: row.player_name,
    fromTeam: {
      id: Number(row.from_id),
      name: row.from_name,
      shortName: row.from_short_name,
      color: row.from_color,
    },
    toTeam: {
      id: Number(row.to_id),
      name: row.to_name,
      shortName: row.to_short_name,
      color: row.to_color,
    },
    at: iso(row.transferred_at),
  }));
}

export type SeasonRules = {
  id: number;
  name: string;
  squadLimit: number | null;
};

/** Musim aktif beserta batas pemain per timnya. */
export async function queryActiveSeasonRules(
  db: Executor,
): Promise<SeasonRules | null> {
  const { rows } = await db.execute(sql`
    select ${seasons.id} as id, ${seasons.name} as name,
      ${seasons.squadLimit} as squad_limit
    from ${seasons} where ${seasons.status} = 'active'
    order by ${seasons.startDate} desc limit 1
  `);
  const row = rows[0] as
    { id: number; name: string; squad_limit: number | null } | undefined;
  return row
    ? {
        id: Number(row.id),
        name: row.name,
        squadLimit: row.squad_limit == null ? null : Number(row.squad_limit),
      }
    : null;
}
