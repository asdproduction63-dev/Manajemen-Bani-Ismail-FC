import "server-only";

import { revalidateTag } from "next/cache";

import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { saveResultWithGoals } from "@/lib/db/mutations/match-goals";
import { queryMatchById } from "@/lib/db/queries/matches";
import { queryMatchGoals } from "@/lib/db/queries/players";
import { queryStandings } from "@/lib/db/queries/standings";
import type { GoalInput } from "@/lib/match-goals";
import type { MatchResultInput } from "@/lib/match-result";
import type { Match, MatchGoal, StandingRow } from "@/lib/types";

export type SaveResultOutcome =
  | { ok: true; match: Match; goals: MatchGoal[]; standings: StandingRow[] }
  | { ok: false; reason: "not_found" | "cancelled" | "invalid_goals" };

/**
 * Simpan hasil laga (dan pencetak golnya bila `goals` diisi) lalu hitung ulang
 * klasemen.
 *
 * Klasemen dan statistik pemain tidak disimpan di tabel: keduanya selalu
 * dihitung dari laga yang selesai. Yang perlu dilakukan setelah menyimpan
 * hanyalah mengedarkan ulang cache klasemen dan daftar laga, supaya beranda,
 * halaman tim, dan API langsung menghitung dari data terbaru.
 *
 * Panggil hanya setelah sesi admin diperiksa. Mengembalikan laga yang tersimpan,
 * golnya, dan klasemen terbaru.
 */
export async function saveMatchResult(
  input: MatchResultInput,
  goals: GoalInput[] | null = null,
): Promise<SaveResultOutcome> {
  const db = getDb();
  const outcome = await saveResultWithGoals(db, input, goals);
  if (!outcome.ok) return outcome;

  revalidateTag(STANDINGS_TAG, { expire: 0 });
  revalidateTag(MATCHES_TAG, { expire: 0 });

  const [match, savedGoals, standings] = await Promise.all([
    queryMatchById(db, input.matchId),
    queryMatchGoals(db, { matchId: input.matchId }),
    queryStandings(db, outcome.seasonId),
  ]);
  return { ok: true, match: match!, goals: savedGoals, standings };
}
