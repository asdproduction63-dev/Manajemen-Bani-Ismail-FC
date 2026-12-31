import { sql } from "drizzle-orm";

import {
  updateMatchResult,
  type UpdateOutcome,
} from "@/lib/db/mutations/match-result";
import type { Database, Executor } from "@/lib/db/queries/executor";
import { matches, matchGoals, players, playerTransfers } from "@/lib/db/schema";
import type { GoalInput } from "@/lib/match-goals";
import type { MatchResultInput } from "@/lib/match-result";

/** Dilempar di dalam transaksi supaya skor yang sempat diubah ikut dibatalkan. */
class InvalidGoals extends Error {}

/**
 * Ganti seluruh gol satu laga. False bila ada pemain yang bukan anggota timnya
 * pada tanggal laga itu. Pencetak gol bunuh diri harus anggota tim lawan.
 */
async function replaceMatchGoals(
  tx: Executor,
  matchId: number,
  goals: GoalInput[],
): Promise<boolean> {
  const ids = [
    ...new Set(
      goals.flatMap(({ scorerId, assistId }) =>
        assistId ? [scorerId, assistId] : [scorerId],
      ),
    ),
  ];
  if (ids.length > 0) {
    // Tim pemain pada tanggal laga: tim asal dari pindah pertama sesudah laga,
    // atau timnya sekarang bila belum pernah pindah sejak itu.
    const { rows } = await tx.execute(sql`
      select p.id, coalesce((
        select x.from_team_id from ${playerTransfers} x
        where x.player_id = p.id and x.transferred_at > m.match_date
        order by x.transferred_at asc, x.id asc limit 1
      ), p.team_id) as team_id, m.home_team_id, m.away_team_id
      from ${players} p cross join ${matches} m
      where m.id = ${matchId} and p.id in (${sql.join(
        ids.map((id) => sql`${id}`),
        sql`, `,
      )})
    `);
    const found = rows as {
      id: number;
      team_id: number;
      home_team_id: number;
      away_team_id: number;
    }[];
    if (found.length === 0) return false;
    const teamOf = new Map(
      found.map((row) => [Number(row.id), Number(row.team_id)]),
    );
    const homeTeamId = Number(found[0].home_team_id);
    const awayTeamId = Number(found[0].away_team_id);
    const opponentOf = (teamId: number) =>
      teamId === homeTeamId ? awayTeamId : homeTeamId;
    // Gol yang sudah tercatat tetap sah, termasuk data lama dari sebelum ada
    // riwayat pindah tim.
    const { rows: recordedRows } = await tx.execute(sql`
      select g.scorer_id as player_id,
        case when not g.is_own_goal then g.team_id
          when g.team_id = m.home_team_id then m.away_team_id
          else m.home_team_id end as team_id
      from ${matchGoals} g join ${matches} m on m.id = g.match_id
      where g.match_id = ${matchId}
      union
      select assist_id, team_id from ${matchGoals}
      where ${matchGoals.matchId} = ${matchId} and assist_id is not null
    `);
    const recorded = new Set(
      (recordedRows as { player_id: number; team_id: number }[]).map(
        (row) => `${Number(row.player_id)}:${Number(row.team_id)}`,
      ),
    );
    const belongs = (playerId: number | null, teamId: number) =>
      playerId === null ||
      teamOf.get(playerId) === teamId ||
      recorded.has(`${playerId}:${teamId}`);
    if (
      !goals.every(
        (goal) =>
          belongs(
            goal.scorerId,
            goal.isOwnGoal ? opponentOf(goal.teamId) : goal.teamId,
          ) &&
          belongs(goal.assistId, goal.teamId),
      )
    )
      return false;
  }

  await tx.execute(
    sql`delete from ${matchGoals} where ${matchGoals.matchId} = ${matchId}`,
  );
  for (const goal of goals) {
    await tx.execute(sql`
      insert into ${matchGoals} (match_id, team_id, scorer_id, assist_id, is_own_goal)
      values (${matchId}, ${goal.teamId}, ${goal.scorerId}, ${goal.assistId}, ${goal.isOwnGoal ?? false})
    `);
  }
  return true;
}

/**
 * Simpan skor dan, bila `goals` diisi, gantikan daftar pencetak golnya dalam
 * satu transaksi. Tanpa `goals`, gol yang sudah tercatat dibiarkan.
 */
export async function saveResultWithGoals(
  db: Database,
  input: MatchResultInput,
  goals: GoalInput[] | null,
): Promise<UpdateOutcome | { ok: false; reason: "invalid_goals" }> {
  try {
    return await db.transaction(async (tx) => {
      const outcome = await updateMatchResult(tx, input);
      if (!outcome.ok || !goals) return outcome;
      if (!(await replaceMatchGoals(tx, input.matchId, goals)))
        throw new InvalidGoals();
      return outcome;
    });
  } catch (error) {
    if (error instanceof InvalidGoals)
      return { ok: false, reason: "invalid_goals" };
    throw error;
  }
}
