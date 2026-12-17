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
  { ok: true; value: MatchResultInput } | { ok: false; errors: ResultErrors };

/** Validasi input dari form admin (nilainya bisa berupa teks). */
export function validateMatchResult(raw: {
  matchId: unknown;
  status: unknown;
  homeScore: unknown;
  awayScore: unknown;
}): ValidationResult {
  const errors: ResultErrors = {};

  const matchId = toInt(raw.matchId);
  if (matchId === null || matchId < 1 || matchId > MAX_ID)
    errors.matchId = "Pertandingan tidak valid.";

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
    if (value === null)
      errors[key] = `${label} wajib diisi dengan angka bulat.`;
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
  if (typeof value === "number")
    return Number.isSafeInteger(value) ? value : null;
  if (typeof value === "string" && /^-?\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}
