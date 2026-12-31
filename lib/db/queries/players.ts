import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import {
  matches,
  matchGoals,
  players,
  seriesInfo,
  seriesLineup,
  teams,
} from "@/lib/db/schema";
import type {
  KeeperStat,
  MatchGoal,
  Player,
  PlayerStat,
  SquadPlayer,
} from "@/lib/types";

type PlayerRow = {
  id: number;
  name: string;
  team_id: number;
  team_name: string;
  team_short_name: string;
  team_color: string | null;
};

/** Pemain aktif semua tim, urut tim lalu nama. */
export async function queryActivePlayers(db: Executor): Promise<Player[]> {
  const { rows } = await db.execute(sql`
    select p.id, p.name, t.id as team_id, t.name as team_name,
      t.short_name as team_short_name, t.color as team_color
    from ${players} p
    join ${teams} t on t.id = p.team_id
    where p.is_active
    order by t.name asc, p.name asc, p.id asc
  `);
  return (rows as PlayerRow[]).map((row) => ({
    id: Number(row.id),
    name: row.name,
    team: {
      id: Number(row.team_id),
      name: row.team_name,
      shortName: row.team_short_name,
      color: row.team_color,
    },
  }));
}

type SquadRow = {
  id: number;
  team_id: number | null;
  name: string;
  jersey_number: number | null;
  is_active: boolean;
};

export const squadColumns = sql`${players.id} as id, ${players.teamId} as team_id,
  ${players.name} as name, ${players.jerseyNumber} as jersey_number,
  ${players.isActive} as is_active`;

export const toSquadPlayer = (row: SquadRow): SquadPlayer => ({
  id: Number(row.id),
  teamId: Number(row.team_id),
  name: row.name,
  jerseyNumber: row.jersey_number == null ? null : Number(row.jersey_number),
  isActive: Boolean(row.is_active),
});

/** Semua pemain yang punya tim liga, aktif lebih dulu, lalu nomor punggung dan nama. */
export async function querySquads(db: Executor): Promise<SquadPlayer[]> {
  const { rows } = await db.execute(sql`
    select ${squadColumns} from ${players}
    where ${players.teamId} is not null
    order by ${players.isActive} desc, ${players.jerseyNumber} asc nulls last,
      ${players.name} asc, ${players.id} asc
  `);
  return (rows as SquadRow[]).map(toSquadPlayer);
}

type StatRow = {
  id: number;
  name: string;
  jersey_number: number | null;
  team_id: number;
  team_name: string;
  team_short_name: string;
  team_color: string | null;
  goals: number | string;
  assists: number | string;
  by_team: {
    id: number;
    name: string;
    short_name: string;
    color: string | null;
    goals: number;
    assists: number;
  }[];
};

/**
 * Gol dan assist per pemain dari laga yang selesai di musim ini, seperti
 * klasemen yang juga hanya menghitung laga selesai. Urut gol, lalu assist,
 * lalu nama. Pemain tanpa gol maupun assist tidak ikut. Totalnya mencakup
 * semua tim pemain itu; rinciannya mengikuti tim pada match_goals.team_id.
 * Gol bunuh diri tidak dihitung sebagai gol pencetaknya.
 */
export async function queryPlayerStats(
  db: Executor,
  seasonId: number,
): Promise<PlayerStat[]> {
  const { rows } = await db.execute(sql`
    with counted as (
      select g.scorer_id as player_id, g.team_id, 1 as goals, 0 as assists
      from ${matchGoals} g join ${matches} m on m.id = g.match_id
      where m.season_id = ${seasonId} and m.status = 'finished'
        and not g.is_own_goal
      union all
      select g.assist_id, g.team_id, 0, 1
      from ${matchGoals} g join ${matches} m on m.id = g.match_id
      where m.season_id = ${seasonId} and m.status = 'finished'
        and g.assist_id is not null
    ),
    per_team as (
      select c.player_id, x.id, x.name, x.short_name, x.color,
        sum(c.goals)::int as goals, sum(c.assists)::int as assists
      from counted c join ${teams} x on x.id = c.team_id
      group by c.player_id, x.id
    )
    select p.id, p.name, p.jersey_number, t.id as team_id, t.name as team_name,
      t.short_name as team_short_name, t.color as team_color,
      sum(pt.goals)::int as goals, sum(pt.assists)::int as assists,
      json_agg(json_build_object(
        'id', pt.id, 'name', pt.name, 'short_name', pt.short_name,
        'color', pt.color, 'goals', pt.goals, 'assists', pt.assists
      ) order by pt.goals desc, pt.assists desc, pt.name asc) as by_team
    from per_team pt
    join ${players} p on p.id = pt.player_id
    join ${teams} t on t.id = p.team_id
    group by p.id, t.id
    order by goals desc, assists desc, p.name asc, p.id asc
  `);
  return (rows as StatRow[]).map((row) => ({
    id: Number(row.id),
    name: row.name,
    jerseyNumber: row.jersey_number == null ? null : Number(row.jersey_number),
    team: {
      id: Number(row.team_id),
      name: row.team_name,
      shortName: row.team_short_name,
      color: row.team_color,
    },
    goals: Number(row.goals),
    assists: Number(row.assists),
    byTeam: (typeof row.by_team === "string"
      ? (JSON.parse(row.by_team) as StatRow["by_team"])
      : row.by_team
    ).map((item) => ({
      team: {
        id: Number(item.id),
        name: item.name,
        shortName: item.short_name,
        color: item.color,
      },
      goals: Number(item.goals),
      assists: Number(item.assists),
    })),
  }));
}

type GoalRow = {
  match_id: number;
  team_id: number;
  scorer_id: number;
  scorer_name: string;
  assist_id: number | null;
  assist_name: string | null;
  is_own_goal: boolean;
};

/** Gol laga-laga musim ini (atau satu laga bila `matchId` diisi), urut dicatat. */
export async function queryMatchGoals(
  db: Executor,
  filter: { seasonId: number } | { matchId: number },
): Promise<MatchGoal[]> {
  const where =
    "matchId" in filter
      ? sql`g.match_id = ${filter.matchId}`
      : sql`m.season_id = ${filter.seasonId}`;
  const { rows } = await db.execute(sql`
    select g.match_id, g.team_id, s.id as scorer_id, s.name as scorer_name,
      a.id as assist_id, a.name as assist_name, g.is_own_goal
    from ${matchGoals} g
    join ${matches} m on m.id = g.match_id
    join ${players} s on s.id = g.scorer_id
    left join ${players} a on a.id = g.assist_id
    where ${where}
    order by g.match_id asc, g.id asc
  `);
  return (rows as GoalRow[]).map((row) => ({
    matchId: Number(row.match_id),
    teamId: Number(row.team_id),
    scorer: { id: Number(row.scorer_id), name: row.scorer_name },
    assist:
      row.assist_id == null
        ? null
        : { id: Number(row.assist_id), name: row.assist_name ?? "" },
    isOwnGoal: Boolean(row.is_own_goal),
  }));
}

/**
 * Jumlah gol bunuh diri pemain satu tim di laga selesai musim ini. Golnya
 * tercatat untuk lawan, jadi yang dihitung gol lawan di laga tim ini.
 */
export async function countTeamOwnGoals(
  db: Executor,
  seasonId: number,
  teamId: number,
): Promise<number> {
  const { rows } = await db.execute(sql`
    select count(*)::int as total
    from ${matchGoals} g join ${matches} m on m.id = g.match_id
    where m.season_id = ${seasonId} and m.status = 'finished'
      and g.is_own_goal and g.team_id <> ${teamId}
      and ${teamId} in (m.home_team_id, m.away_team_id)
  `);
  return Number((rows as { total: number }[])[0].total);
}

type KeeperRow = {
  id: number;
  name: string;
  jersey_number: number | null;
  team_id: number | null;
  team_name: string | null;
  team_short_name: string | null;
  team_color: string | null;
  games: number | string;
  clean_sheets: number | string;
};

/**
 * Kiper musim ini. Kiper satu tim di satu laga diambil dari susunan series di
 * tanggal laga itu (tanda GK); clean sheet berarti lawannya tidak mencetak gol.
 * Hanya laga selesai yang dihitung, sama seperti klasemen. Urut clean sheet,
 * lalu laga terbanyak, lalu nama.
 */
export async function queryKeeperStats(
  db: Executor,
  seasonId: number,
): Promise<KeeperStat[]> {
  const { rows } = await db.execute(sql`
    with sides as (
      select (m.match_date at time zone 'Asia/Jakarta')::date as play_date,
        m.home_team_id as team_id, m.away_score as conceded
      from ${matches} m
      where m.season_id = ${seasonId} and m.status = 'finished'
      union all
      select (m.match_date at time zone 'Asia/Jakarta')::date,
        m.away_team_id, m.home_score
      from ${matches} m
      where m.season_id = ${seasonId} and m.status = 'finished'
    )
    select p.id, p.name, p.jersey_number, t.id as team_id, t.name as team_name,
      t.short_name as team_short_name, t.color as team_color,
      count(*)::int as games,
      (count(*) filter (where s.conceded = 0))::int as clean_sheets
    from sides s
    join ${seriesInfo} si on si.play_date = s.play_date
    join ${seriesLineup} l on l.series_id = si.id and l.team_id = s.team_id
      and l.is_keeper and l.player_id is not null
    join ${players} p on p.id = l.player_id
    left join ${teams} t on t.id = p.team_id
    group by p.id, t.id
    order by clean_sheets desc, games desc, p.name asc, p.id asc
  `);
  return (rows as KeeperRow[]).map((row) => ({
    id: Number(row.id),
    name: row.name,
    jerseyNumber: row.jersey_number == null ? null : Number(row.jersey_number),
    team:
      row.team_id == null
        ? null
        : {
            id: Number(row.team_id),
            name: row.team_name ?? "",
            shortName: row.team_short_name ?? "",
            color: row.team_color,
          },
    games: Number(row.games),
    cleanSheets: Number(row.clean_sheets),
  }));
}
