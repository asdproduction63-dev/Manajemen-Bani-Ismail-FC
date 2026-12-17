import { cacheLife, cacheTag } from "next/cache";

import { MATCHES_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryRecentResults } from "@/lib/db/queries/matches";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import type { Match } from "@/lib/types";

/** Batas aman satu halaman; satu musim liga internal jauh di bawah angka ini. */
const RESULT_LIMIT = 200;

export type ResultsData = { seasonName: string; matches: Match[] };

/** Laga selesai (dan laga batal yang sudah lewat) di musim aktif, terbaru dulu. */
export async function getResults(): Promise<ResultsData | null> {
  "use cache";
  cacheTag(MATCHES_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await findActiveSeason(db);
  if (!season) return null;

  const matches = await queryRecentResults(db, {
    seasonId: season.id,
    limit: RESULT_LIMIT,
    includeCancelled: true,
  });
  return { seasonName: season.name, matches };
}
