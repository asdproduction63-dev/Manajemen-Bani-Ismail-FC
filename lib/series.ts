import type { Point } from "@/lib/geo";
import type { Team } from "@/lib/types";

export type LineupRole = "player" | "captain" | "acting_captain";

export const ROLE_LABEL: Record<LineupRole, string> = {
  player: "Pemain",
  captain: "Kapten",
  acting_captain: "Plt. kapten",
};

/** Satu nama dalam susunan series. */
export type LineupEntry = {
  /** null untuk nama yang belum terdaftar sebagai pemain. */
  playerId: number | null;
  name: string;
  /** null berarti cadangan seluruh tim. */
  teamId: number | null;
  role: LineupRole;
  isKeeper: boolean;
};

export type SeriesInfo = {
  id: number;
  /** YYYY-MM-DD, WIB. */
  playDate: string;
  title: string;
  startAt: string;
  endAt: string | null;
  venue: string | null;
  venueAddress: string | null;
  venuePoint: Point | null;
  mapsUrl: string | null;
  feePlayer: number | null;
  feeKeeper: number | null;
  contactName: string | null;
  /** Angka saja, berawalan kode negara. */
  contactWhatsapp: string | null;
  paymentInfo: string | null;
  notes: string | null;
  lineup: LineupEntry[];
};

/** Info series untuk halaman publik, plus jam kick off laga pertama hari itu. */
export type SeriesBoard = {
  series: SeriesInfo;
  teams: Team[];
  kickoffAt: string | null;
  /** Nama yang mendaftar ikut, urut waktu daftar. */
  signups: string[];
};

/** Batas tarik nama: sehari sebelum hari main, pukul 07.00 WIB. */
export function withdrawDeadline(playDate: string): string {
  const day = new Date(`${playDate}T07:00:00+07:00`);
  day.setUTCDate(day.getUTCDate() - 1);
  return day.toISOString();
}

const ROLE_ORDER: Record<LineupRole, number> = {
  captain: 0,
  acting_captain: 1,
  player: 2,
};

/** Kapten lebih dulu, kiper paling akhir, sisanya urut nama. */
export function sortLineup(entries: LineupEntry[]): LineupEntry[] {
  return [...entries].sort(
    (a, b) =>
      Number(a.isKeeper) - Number(b.isKeeper) ||
      ROLE_ORDER[a.role] - ROLE_ORDER[b.role] ||
      a.name.localeCompare(b.name, "id"),
  );
}

/** Susunan per tim (hanya tim yang punya pemain), lalu daftar cadangan. */
export function groupLineup(lineup: LineupEntry[], teams: Team[]) {
  const squads = teams
    .map((team) => ({
      team,
      entries: sortLineup(lineup.filter((entry) => entry.teamId === team.id)),
    }))
    .filter((squad) => squad.entries.length > 0);
  const reserves = sortLineup(lineup.filter((entry) => entry.teamId === null));
  return { squads, reserves };
}

export const whatsappHref = (number: string) => `https://wa.me/${number}`;
