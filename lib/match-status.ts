import type { Match, MatchStatus } from "@/lib/types";

export const MATCH_STATUS_LABEL: Record<MatchStatus, string> = {
  scheduled: "Terjadwal",
  live: "Live",
  finished: "Selesai",
  cancelled: "Dibatalkan",
};

/**
 * Skor yang boleh ditampilkan. Hanya laga live (skor sementara) dan selesai
 * yang punya skor; laga terjadwal belum, dan laga batal tidak pernah
 * menampilkan skor walau sempat terisi sebelum dibatalkan.
 */
export function visibleScore(match: Match): { home: number; away: number } | null {
  if (match.status !== "live" && match.status !== "finished") return null;
  if (match.homeScore === null || match.awayScore === null) return null;
  return { home: match.homeScore, away: match.awayScore };
}

/**
 * Kalimat hasil untuk laga live atau selesai, mis. "Tim Putih menang 3-1"
 * atau "Skor imbang 0-0". Laga terjadwal dan batal: null.
 */
export function matchOutcome(match: Match): string | null {
  const score = visibleScore(match);
  if (!score) return null;
  const { home, away } = score;
  const leader = home > away ? match.homeTeam : away > home ? match.awayTeam : null;
  const tally = `${Math.max(home, away)}-${Math.min(home, away)}`;

  if (match.status === "finished") {
    return leader ? `${leader.name} menang ${tally}` : `Berakhir imbang ${tally}`;
  }
  return leader ? `${leader.name} unggul ${tally}` : `Skor imbang ${tally}`;
}
