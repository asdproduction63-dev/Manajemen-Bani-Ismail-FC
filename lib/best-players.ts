import type { PlayerStat } from "@/lib/types";

/**
 * Pemain terbaik: gol terbanyak, lalu assist terbanyak. Bila beberapa pemain
 * sama persis, semuanya dikembalikan supaya tidak ada yang dipilih sembarangan.
 * `stats` sudah urut dari queryPlayerStats.
 */
export function bestPlayers(stats: PlayerStat[]): PlayerStat[] {
  const [top] = stats;
  if (!top) return [];
  return stats.filter(
    (row) => row.goals === top.goals && row.assists === top.assists,
  );
}
