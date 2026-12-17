import { eq, ne, sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { matches } from "@/lib/db/schema";
import type { MatchResultInput } from "@/lib/match-result";

export type UpdateOutcome =
  | { ok: true; seasonId: number }
  | { ok: false; reason: "not_found" | "cancelled" };

/**
 * Menyimpan skor laga. Laga yang dibatalkan tidak bisa diberi hasil; laga
 * yang sudah selesai boleh dikoreksi.
 */
export async function updateMatchResult(
  db: Executor,
  input: MatchResultInput,
): Promise<UpdateOutcome> {
  // Syarat "tidak dibatalkan" ikut di perintah update, supaya laga yang
  // dibatalkan bersamaan tidak sempat terisi skor.
  const updated = await db.execute(sql`
    update ${matches}
    set status = ${input.status},
        home_score = ${input.homeScore},
        away_score = ${input.awayScore},
        updated_at = now()
    where ${eq(matches.id, input.matchId)} and ${ne(matches.status, "cancelled")}
    returning season_id
  `);
  const row = updated.rows[0] as { season_id: number } | undefined;
  if (row) return { ok: true, seasonId: Number(row.season_id) };

  const existing = await db.execute(
    sql`select 1 from ${matches} where ${eq(matches.id, input.matchId)}`,
  );
  return {
    ok: false,
    reason: existing.rows.length > 0 ? "cancelled" : "not_found",
  };
}
