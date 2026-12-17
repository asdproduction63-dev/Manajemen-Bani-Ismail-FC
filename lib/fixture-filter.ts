import type { MatchStatus } from "@/lib/types";

/** Pilihan status di halaman jadwal. Laga selesai ada di halaman hasil. */
export const FIXTURE_STATUS_OPTIONS = [
  { value: "semua", label: "Semua", statuses: ["live", "scheduled"] },
  { value: "live", label: "Live", statuses: ["live"] },
  { value: "akan-datang", label: "Akan datang", statuses: ["scheduled"] },
  { value: "batal", label: "Dibatalkan", statuses: ["cancelled"] },
] as const satisfies readonly {
  value: string;
  label: string;
  statuses: readonly MatchStatus[];
}[];

export type FixtureStatusFilter = (typeof FIXTURE_STATUS_OPTIONS)[number]["value"];

export type FixtureFilter = { teamId: number | null; status: FixtureStatusFilter };

export const DEFAULT_FIXTURE_FILTER: FixtureFilter = { teamId: null, status: "semua" };

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/** Baca ?tim= dan ?status= dari URL; nilai yang tidak dikenal kembali ke bawaan. */
export function parseFixtureFilter(params: SearchParams): FixtureFilter {
  const rawTeam = first(params.tim) ?? "";
  const teamId = /^\d+$/.test(rawTeam) && Number(rawTeam) > 0 ? Number(rawTeam) : null;

  const rawStatus = first(params.status);
  const status =
    FIXTURE_STATUS_OPTIONS.find((option) => option.value === rawStatus)?.value ??
    DEFAULT_FIXTURE_FILTER.status;

  return { teamId: Number.isSafeInteger(teamId) ? teamId : null, status };
}

/** Untuk API: kosong berarti bawaan, nilai asing menjadi null supaya bisa ditolak. */
export function readFixtureStatus(raw: string | null): FixtureStatusFilter | null {
  if (!raw) return DEFAULT_FIXTURE_FILTER.status;
  return FIXTURE_STATUS_OPTIONS.find((option) => option.value === raw)?.value ?? null;
}

export function statusesFor(status: FixtureStatusFilter): MatchStatus[] {
  return [...FIXTURE_STATUS_OPTIONS.find((option) => option.value === status)!.statuses];
}

/** URL halaman jadwal untuk filter ini; nilai bawaan tidak ditulis. */
export function fixtureFilterHref({ teamId, status }: FixtureFilter): string {
  const params = new URLSearchParams();
  if (teamId) params.set("tim", String(teamId));
  if (status !== DEFAULT_FIXTURE_FILTER.status) params.set("status", status);
  const query = params.toString();
  return query ? `/jadwal?${query}` : "/jadwal";
}

/** Pesan saat filter tidak menemukan laga, sesuai tim dan status yang dipilih. */
export function emptyFixtureMessage(
  status: FixtureStatusFilter,
  teamName: string | null,
): string {
  const forTeam = teamName ? ` untuk ${teamName}` : "";
  switch (status) {
    case "live":
      return `Tidak ada laga yang sedang berlangsung${forTeam}.`;
    case "akan-datang":
      return `Belum ada laga terjadwal${forTeam}.`;
    case "batal":
      return `Tidak ada laga yang dibatalkan${forTeam}.`;
    default:
      return teamName
        ? `${teamName} belum punya jadwal pertandingan.`
        : "Belum ada jadwal pertandingan.";
  }
}
