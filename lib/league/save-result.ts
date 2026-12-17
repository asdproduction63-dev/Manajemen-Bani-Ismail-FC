import "server-only";

import { revalidateTag } from "next/cache";

import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { updateMatchResult } from "@/lib/db/mutations/match-result";
import { queryMatchById } from "@/lib/db/queries/matches";
import { queryStandings } from "@/lib/db/queries/standings";
import type { MatchResultInput } from "@/lib/match-result";
import type { Match, StandingRow } from "@/lib/types";

export type SaveResultOutcome =
  | { ok: true; match: Match; standings: StandingRow[] }
  | { ok: false; reason: "not_found" | "cancelled" };

/**
 * Simpan hasil laga lalu hitung ulang klasemen.
 *
 * Klasemen tidak disimpan di tabel: ia selalu dihitung dari laga yang selesai.
 * Yang perlu dilakukan setelah menyimpan hanyalah mengedarkan ulang cache
 * klasemen dan daftar laga, supaya beranda, halaman tim, dan API langsung
 * menghitung dari data terbaru.
 *
 * Panggil hanya setelah sesi admin diperiksa. Mengembalikan laga yang tersimpan
 * dan klasemen terbaru.
 */
export async function saveMatchResult(
  input: MatchResultInput,
): Promise<SaveResultOutcome> {
  const db = getDb();
  const outcome = await updateMatchResult(db, input);
  if (!outcome.ok) return outcome;

  revalidateTag(STANDINGS_TAG, { expire: 0 });
  revalidateTag(MATCHES_TAG, { expire: 0 });

  const [match, standings] = await Promise.all([
    queryMatchById(db, input.matchId),
    queryStandings(db, outcome.seasonId),
  ]);
  return { ok: true, match: match!, standings };
}
