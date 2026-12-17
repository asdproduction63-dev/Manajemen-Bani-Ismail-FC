import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { matches } from "@/lib/db/schema";
import type { MatchFormData } from "@/lib/match-form";

export async function insertMatch(
  db: Executor,
  input: MatchFormData,
  { createdBy, seasonId }: { createdBy: string; seasonId: number },
): Promise<number> {
  const { rows } = await db.execute(sql`
    insert into ${matches}
      (season_id, home_team_id, away_team_id, match_date, venue, status, notes, created_by)
    values (${seasonId}, ${input.homeTeamId}, ${input.awayTeamId}, ${input.matchDate},
      ${input.venue}, ${input.status}, ${input.notes}, ${createdBy})
    returning id
  `);
  return Number((rows[0] as { id: number }).id);
}

/**
 * Mengubah jadwal atau membatalkan laga. false bila laganya sudah live atau
 * selesai: syaratnya ikut di perintah update, supaya skor yang disimpan
 * bersamaan tidak terhapus.
 */
export async function updateSchedule(
  db: Executor,
  id: number,
  input: MatchFormData,
): Promise<boolean> {
  const { rows } = await db.execute(sql`
    update ${matches}
    set home_team_id = ${input.homeTeamId}, away_team_id = ${input.awayTeamId},
        match_date = ${input.matchDate}, venue = ${input.venue},
        status = ${input.status}, notes = ${input.notes},
        home_score = null, away_score = null, updated_at = now()
    where ${matches.id} = ${id} and ${matches.status} in ('scheduled', 'cancelled')
    returning id
  `);
  return rows.length > 0;
}
