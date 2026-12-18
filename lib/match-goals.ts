import { MAX_ID } from "@/lib/id";

/** Gol yang dikirim form skor: tim, pencetak, dan assist (boleh kosong). */
export type GoalInput = {
  teamId: number;
  scorerId: number;
  assistId: number | null;
};

const isId = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isSafeInteger(value) &&
  value >= 1 &&
  value <= MAX_ID;

/**
 * Memeriksa daftar gol dari form skor. Jumlah gol yang dicatat untuk satu tim
 * tidak boleh melebihi skor tim itu; boleh kurang, karena pencetak gol tidak
 * wajib diisi. Kepemilikan pemain diperiksa di database saat menyimpan.
 */
export function parseGoals(
  raw: unknown,
  match: {
    homeTeamId: number;
    awayTeamId: number;
    homeScore: number;
    awayScore: number;
  },
): { ok: true; goals: GoalInput[] } | { ok: false; error: string } {
  if (!Array.isArray(raw))
    return { ok: false, error: "Daftar gol tidak valid." };

  const goals: GoalInput[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null)
      return { ok: false, error: "Daftar gol tidak valid." };
    const { teamId, scorerId, assistId } = item as Record<string, unknown>;
    if (teamId !== match.homeTeamId && teamId !== match.awayTeamId)
      return {
        ok: false,
        error: "Gol harus milik salah satu tim yang bertanding.",
      };
    if (!isId(scorerId)) return { ok: false, error: "Pilih pencetak gol." };
    if (assistId != null && !isId(assistId))
      return { ok: false, error: "Pemberi assist tidak valid." };
    if (assistId === scorerId)
      return {
        ok: false,
        error: "Pencetak gol tidak bisa memberi assist untuk dirinya.",
      };
    goals.push({ teamId, scorerId, assistId: assistId ?? null });
  }

  const count = (teamId: number) =>
    goals.filter((goal) => goal.teamId === teamId).length;
  if (
    count(match.homeTeamId) > match.homeScore ||
    count(match.awayTeamId) > match.awayScore
  )
    return { ok: false, error: "Pencetak gol lebih banyak dari skor." };

  return { ok: true, goals };
}
