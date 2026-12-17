import { and, eq, sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { matches, teams } from "@/lib/db/schema";
import type { StandingRow } from "@/lib/types";

type AggregateRow = {
  team_id: number;
  name: string;
  short_name: string;
  color: string | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
};

/**
 * Klasemen satu musim, dihitung langsung di Postgres dari laga berstatus finished.
 * Menang 3, seri 1, kalah 0. Urutan: poin, selisih gol, gol memasukkan, lalu nama tim.
 * Urutannya harus sama dengan `calculateStandings`, yang dipakai preview admin.
 * Semua tim ikut tampil, termasuk yang belum bermain.
 */
export async function queryStandings(
  db: Executor,
  seasonId: number,
): Promise<StandingRow[]> {
  const finished = and(
    eq(matches.seasonId, seasonId),
    eq(matches.status, "finished"),
  );

  const { rows } = await db.execute(sql`
    with results as (
      select ${matches.homeTeamId} as team_id, ${matches.homeScore} as gf, ${matches.awayScore} as ga
      from ${matches} where ${finished}
      union all
      select ${matches.awayTeamId}, ${matches.awayScore}, ${matches.homeScore}
      from ${matches} where ${finished}
    ),
    totals as (
      select
        t.id as team_id,
        t.name,
        t.short_name,
        t.color,
        count(r.team_id)::int as played,
        (count(*) filter (where r.gf > r.ga))::int as won,
        (count(*) filter (where r.gf = r.ga))::int as drawn,
        (count(*) filter (where r.gf < r.ga))::int as lost,
        coalesce(sum(r.gf), 0)::int as goals_for,
        coalesce(sum(r.ga), 0)::int as goals_against
      from ${teams} t
      left join results r on r.team_id = t.id
      group by t.id
    )
    select *,
      goals_for - goals_against as goal_difference,
      won * 3 + drawn as points
    from totals
    order by points desc, goal_difference desc, goals_for desc, lower(name) collate "C" asc, team_id asc
  `);

  return (rows as AggregateRow[]).map((row, index) => ({
    position: index + 1,
    team: {
      id: Number(row.team_id),
      name: row.name,
      shortName: row.short_name,
      color: row.color,
    },
    played: row.played,
    won: row.won,
    drawn: row.drawn,
    lost: row.lost,
    goalsFor: row.goals_for,
    goalsAgainst: row.goals_against,
    goalDifference: row.goal_difference,
    points: row.points,
  }));
}
