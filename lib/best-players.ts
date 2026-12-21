import type { KeeperStat, PlayerStat } from "@/lib/types";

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

/**
 * GK terbaik: clean sheet terbanyak, lalu laga terbanyak. Kosong bila belum
 * ada clean sheet. `keepers` sudah urut dari queryKeeperStats.
 */
export function bestKeepers(keepers: KeeperStat[]): KeeperStat[] {
  const [top] = keepers;
  if (!top || top.cleanSheets === 0) return [];
  return keepers.filter(
    (row) => row.cleanSheets === top.cleanSheets && row.games === top.games,
  );
}
