import { parseId } from "@/lib/id";
import { toIso, toLocalInput } from "@/lib/local-time";
import type { AdminMatch, Match, Team } from "@/lib/types";

export const VENUE_MAX = 120;
export const NOTES_MAX = 500;

export type MatchFormValues = {
  homeTeamId: string;
  awayTeamId: string;
  matchDate: string;
  venue: string;
  status: string;
  notes: string;
};
export type MatchFormErrors = Partial<Record<keyof MatchFormValues, string>>;

/** Status yang diatur lewat form jadwal; live dan selesai diatur lewat form skor. */
export const SCHEDULE_STATUS_LABEL = {
  scheduled: "Terjadwal",
  cancelled: "Dibatalkan",
} as const;
export type ScheduleStatus = keyof typeof SCHEDULE_STATUS_LABEL;

export type MatchFormData = {
  homeTeamId: number;
  awayTeamId: number;
  matchDate: string;
  venue: string | null;
  status: ScheduleStatus;
  notes: string | null;
};

export const toMatchFormValues = (
  match: AdminMatch | null,
): MatchFormValues => ({
  homeTeamId: match ? String(match.homeTeam.id) : "",
  awayTeamId: match ? String(match.awayTeam.id) : "",
  matchDate: match ? toLocalInput(match.matchDate) : "",
  venue: match?.venue ?? "",
  status: match?.status === "cancelled" ? "cancelled" : "scheduled",
  notes: match?.notes ?? "",
});

/** Menangkap tahun salah ketik, mis. 0226. */
const isPlausibleYear = (iso: string) => {
  const year = Number(iso.slice(0, 4));
  return year >= 2000 && year <= 2100;
};

/** `others` adalah laga lain di musim ini, untuk menolak jadwal yang bertabrakan. */
export function parseMatchForm(
  values: MatchFormValues,
  teams: Team[],
  others: Match[],
): { ok: true; data: MatchFormData } | { ok: false; errors: MatchFormErrors } {
  const errors: MatchFormErrors = {};
  const findTeam = (raw: string) => {
    const id = parseId(raw);
    return teams.find((team) => team.id === id);
  };
  const home = findTeam(values.homeTeamId);
  const away = findTeam(values.awayTeamId);
  const matchDate = toIso(values.matchDate);
  const venue = values.venue.trim();
  const notes = values.notes.trim();
  const status = values.status;

  if (!home) errors.homeTeamId = "Pilih tim kandang.";
  if (!away) errors.awayTeamId = "Pilih tim tandang.";
  else if (home?.id === away.id)
    errors.awayTeamId = "Tim tandang harus berbeda dari tim kandang.";

  if (!matchDate) errors.matchDate = "Isi tanggal dan jam mulai.";
  else if (!isPlausibleYear(matchDate)) errors.matchDate = "Periksa tahunnya.";
  else if (home && away && status !== "cancelled") {
    const clash = others.find(
      (match) =>
        match.status !== "cancelled" &&
        Date.parse(match.matchDate) === Date.parse(matchDate) &&
        [match.homeTeam.id, match.awayTeam.id].some(
          (id) => id === home.id || id === away.id,
        ),
    );
    if (clash)
      errors.matchDate = `Bentrok dengan ${clash.homeTeam.name} lawan ${clash.awayTeam.name} di jam yang sama.`;
  }

  if (venue.length > VENUE_MAX)
    errors.venue = `Lokasi paling panjang ${VENUE_MAX} huruf.`;
  if (!Object.hasOwn(SCHEDULE_STATUS_LABEL, status))
    errors.status = "Pilih status laga.";
  if (notes.length > NOTES_MAX)
    errors.notes = `Catatan paling panjang ${NOTES_MAX} huruf.`;

  if (!home || !away || !matchDate || Object.keys(errors).length > 0)
    return { ok: false, errors };
  return {
    ok: true,
    data: {
      homeTeamId: home.id,
      awayTeamId: away.id,
      matchDate,
      venue: venue || null,
      status: status as ScheduleStatus,
      notes: notes || null,
    },
  };
}
