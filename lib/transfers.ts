import type { MatchGoal, SquadPlayer, Team } from "@/lib/types";

/** Satu kali pindah tim. `at` dalam ISO 8601. */
export type Transfer = {
  id: number;
  playerId: number;
  playerName: string;
  fromTeam: Team;
  toTeam: Team;
  at: string;
};

/**
 * Bursa transfer terbuka di antara dua series: ditutup sejak laga pertama satu
 * hari pertandingan dimulai sampai semua laga hari itu selesai atau dibatalkan.
 */
export type TransferWindow = {
  open: boolean;
  /** Mulai laga pertama series berikutnya, saat bursa ditutup lagi. */
  closesAt: string | null;
};

/** Tim pemain pada waktu `at`, dihitung mundur dari riwayat pindahnya. */
export function teamAt(
  player: Pick<SquadPlayer, "id" | "teamId">,
  at: string,
  transfers: Pick<Transfer, "playerId" | "fromTeam" | "at">[],
): number {
  const time = Date.parse(at);
  const later = transfers
    .filter(
      (transfer) =>
        transfer.playerId === player.id && Date.parse(transfer.at) > time,
    )
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return later.length > 0 ? later[0].fromTeam.id : player.teamId;
}

/**
 * Pemain yang boleh dicatat mencetak gol untuk `teamId` di laga tanggal
 * `matchDate`: anggota tim itu pada tanggal tersebut, ditambah pemain yang
 * sudah tercatat untuk tim itu di laga ini (data lama sebelum ada riwayat).
 * `goals` hanya gol laga ini; gol bunuh diri untuk lawan dicetak pemain tim ini.
 */
export function rosterAt(
  players: SquadPlayer[],
  transfers: Pick<Transfer, "playerId" | "fromTeam" | "at">[],
  goals: MatchGoal[],
  teamId: number,
  matchDate: string,
): SquadPlayer[] {
  const recorded = new Set(
    goals
      .filter((goal) => (goal.teamId === teamId) !== goal.isOwnGoal)
      .flatMap((goal) =>
        goal.assist ? [goal.scorer.id, goal.assist.id] : [goal.scorer.id],
      ),
  );
  return players.filter(
    (player) =>
      recorded.has(player.id) ||
      teamAt(player, matchDate, transfers) === teamId,
  );
}

export const MAX_SQUAD_LIMIT = 99;

/** Isian batas pemain: kosong berarti tanpa batas. */
export function parseSquadLimit(
  raw: string,
):
  | { ok: true; data: number | null }
  | { ok: false; errors: { squadLimit: string } } {
  const value = raw.trim();
  if (value === "") return { ok: true, data: null };
  if (
    !/^\d+$/.test(value) ||
    Number(value) < 1 ||
    Number(value) > MAX_SQUAD_LIMIT
  )
    return {
      ok: false,
      errors: {
        squadLimit: `Isi angka 1 sampai ${MAX_SQUAD_LIMIT}, atau kosongkan untuk tanpa batas.`,
      },
    };
  return { ok: true, data: Number(value) };
}
