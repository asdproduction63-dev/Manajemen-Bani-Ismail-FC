import { sql } from "drizzle-orm";

import {
  updateMatchResult,
  type UpdateOutcome,
} from "@/lib/db/mutations/match-result";
import type { Database, Executor } from "@/lib/db/queries/executor";
import { matchGoals, players } from "@/lib/db/schema";
import type { GoalInput } from "@/lib/match-goals";
import type { MatchResultInput } from "@/lib/match-result";

/** Dilempar di dalam transaksi supaya skor yang sempat diubah ikut dibatalkan. */
class InvalidGoals extends Error {}

/** Ganti seluruh gol satu laga. False bila ada pemain yang bukan anggota timnya. */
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
    const { rows } = await tx.execute(sql`
      select id, team_id from ${players}
      where ${players.id} in (${sql.join(
        ids.map((id) => sql`${id}`),
        sql`, `,
      )})
    `);
    const teamOf = new Map(
      (rows as { id: number; team_id: number }[]).map((row) => [
        Number(row.id),
        Number(row.team_id),
      ]),
    );
    const belongs = (playerId: number | null, teamId: number) =>
      playerId === null || teamOf.get(playerId) === teamId;
    if (
      !goals.every(
        (goal) =>
          belongs(goal.scorerId, goal.teamId) &&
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
      insert into ${matchGoals} (match_id, team_id, scorer_id, assist_id)
      values (${matchId}, ${goal.teamId}, ${goal.scorerId}, ${goal.assistId})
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
