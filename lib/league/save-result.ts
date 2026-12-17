import "server-only";

import { updateTag } from "next/cache";

import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import {
  updateMatchResult,
  validateMatchResult,
  type ResultErrors,
} from "@/lib/db/mutations/match-result";
import { queryMatchById } from "@/lib/db/queries/matches";
import { queryStandings } from "@/lib/db/queries/standings";
import type { Match, StandingRow } from "@/lib/types";

export type SaveResultOutcome =
  | { ok: true; match: Match; standings: StandingRow[] }
  | { ok: false; errors: ResultErrors };

/**
 * Simpan hasil laga lalu hitung ulang klasemen.
 *
 * Klasemen tidak disimpan di tabel: ia selalu dihitung dari laga yang selesai.
 * Yang perlu dilakukan setelah menyimpan hanyalah mengedarkan ulang cache
 * klasemen dan daftar laga, supaya beranda, halaman tim, dan API langsung
 * menghitung dari data terbaru. `updateTag` hanya berlaku di Server Action,
 * jadi panggil fungsi ini dari Server Action admin yang sudah memeriksa sesi login.
 *
 * Mengembalikan laga yang tersimpan dan klasemen terbaru untuk preview admin.
 */
export async function saveMatchResult(raw: {
  matchId: unknown;
  status: unknown;
  homeScore: unknown;
  awayScore: unknown;
}): Promise<SaveResultOutcome> {
  const validation = validateMatchResult(raw);
  if (!validation.ok) return validation;

  const db = getDb();
  const outcome = await updateMatchResult(db, validation.value);
  if (!outcome.ok) {
    return {
      ok: false,
      errors: {
        matchId:
          outcome.reason === "cancelled"
            ? "Pertandingan ini dibatalkan, jadi tidak bisa diberi skor."
            : "Pertandingan tidak ditemukan.",
      },
    };
  }

  updateTag(STANDINGS_TAG);
  updateTag(MATCHES_TAG);

  const [match, standings] = await Promise.all([
    queryMatchById(db, validation.value.matchId),
    queryStandings(db, outcome.seasonId),
  ]);
  return { ok: true, match: match!, standings };
}
