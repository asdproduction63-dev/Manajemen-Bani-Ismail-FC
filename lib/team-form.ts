import type { Team } from "@/lib/types";

export const TEAM_NAME_MAX = 80;
export const TEAM_SHORT_NAME_MAX = 20;
export const DEFAULT_TEAM_COLOR = "#0b1f4b";

export type TeamFormValues = { name: string; shortName: string; color: string };
export type TeamFormErrors = Partial<Record<keyof TeamFormValues, string>>;

export const toTeamFormValues = (team: Team | null): TeamFormValues => ({
  name: team?.name ?? "",
  shortName: team?.shortName ?? "",
  color: team?.color ?? DEFAULT_TEAM_COLOR,
});

const normalize = (text: string) => text.trim().replace(/\s+/g, " ");

/** `others` adalah tim lain, untuk menolak nama ganda. */
export function parseTeamForm(
  values: TeamFormValues,
  others: Pick<Team, "name">[],
):
  { ok: true; data: Omit<Team, "id"> } | { ok: false; errors: TeamFormErrors } {
  const errors: TeamFormErrors = {};
  const name = normalize(values.name);
  const shortName = normalize(values.shortName);
  const color = values.color.trim().toLowerCase();

  if (!name) errors.name = "Isi nama tim.";
  else if (name.length > TEAM_NAME_MAX)
    errors.name = `Nama paling panjang ${TEAM_NAME_MAX} huruf.`;
  else if (
    others.some((team) => team.name.toLowerCase() === name.toLowerCase())
  )
    errors.name = "Nama ini sudah dipakai tim lain.";

  if (!shortName) errors.shortName = "Isi nama singkat.";
  else if (shortName.length > TEAM_SHORT_NAME_MAX)
    errors.shortName = `Nama singkat paling panjang ${TEAM_SHORT_NAME_MAX} huruf.`;

  if (!/^#[0-9a-f]{6}$/.test(color)) errors.color = "Pilih warna seragam.";

  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, data: { name, shortName, color } };
}
