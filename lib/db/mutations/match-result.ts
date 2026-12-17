import { eq, ne, sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { matches } from "@/lib/db/schema";
import { MAX_ID } from "@/lib/id";

/** Batas atas skor: menangkap salah ketik tanpa membatasi laga futsal yang wajar. */
export const MAX_SCORE = 99;

export type MatchResultInput = {
  matchId: number;
  /** `finished` untuk hasil akhir, `live` untuk skor sementara. */
  status: "finished" | "live";
  homeScore: number;
  awayScore: number;
};

export type ResultErrors = Partial<
  Record<"matchId" | "status" | "homeScore" | "awayScore", string>
>;

export type ValidationResult =
  | { ok: true; value: MatchResultInput }
  | { ok: false; errors: ResultErrors };

/** Validasi input dari form admin (nilainya bisa berupa teks). */
export function validateMatchResult(raw: {
  matchId: unknown;
  status: unknown;
  homeScore: unknown;
  awayScore: unknown;
}): ValidationResult {
  const errors: ResultErrors = {};

  const matchId = toInt(raw.matchId);
  if (matchId === null || matchId < 1 || matchId > MAX_ID) errors.matchId = "Pertandingan tidak valid.";

  const status = raw.status;
  if (status !== "finished" && status !== "live") {
    errors.status = "Status harus selesai atau sedang berlangsung.";
  }

  const homeScore = toInt(raw.homeScore);
  const awayScore = toInt(raw.awayScore);
  for (const [key, value, label] of [
    ["homeScore", homeScore, "Skor kandang"],
    ["awayScore", awayScore, "Skor tandang"],
  ] as const) {
    if (value === null) errors[key] = `${label} wajib diisi dengan angka bulat.`;
    else if (value < 0) errors[key] = `${label} tidak boleh negatif.`;
    else if (value > MAX_SCORE) errors[key] = `${label} maksimal ${MAX_SCORE}.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      matchId: matchId!,
      status: status as MatchResultInput["status"],
      homeScore: homeScore!,
      awayScore: awayScore!,
    },
  };
}

function toInt(value: unknown): number | null {
  if (typeof value === "number") return Number.isSafeInteger(value) ? value : null;
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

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
