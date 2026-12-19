import type { SquadPlayer } from "@/lib/types";

export const PLAYER_NAME_MAX = 80;
export const JERSEY_MAX = 99;

export type PlayerFormValues = {
  name: string;
  jerseyNumber: string;
  /** "aktif" atau "nonaktif". */
  status: string;
};
export type PlayerFormErrors = Partial<Record<keyof PlayerFormValues, string>>;
export type PlayerInput = {
  name: string;
  jerseyNumber: number | null;
  isActive: boolean;
};

export const toPlayerFormValues = (
  player: SquadPlayer | null,
): PlayerFormValues => ({
  name: player?.name ?? "",
  jerseyNumber: player?.jerseyNumber == null ? "" : String(player.jerseyNumber),
  status: player && !player.isActive ? "nonaktif" : "aktif",
});

const normalize = (text: string) => text.trim().replace(/\s+/g, " ");

/**
 * `teammates` adalah pemain lain di tim yang sama (atau semua pemain untuk
 * pemain umum tanpa tim), untuk menolak nama ganda.
 */
export function parsePlayerForm(
  values: PlayerFormValues,
  teammates: Pick<SquadPlayer, "name">[],
  scope: "team" | "all" = "team",
): { ok: true; data: PlayerInput } | { ok: false; errors: PlayerFormErrors } {
  const errors: PlayerFormErrors = {};
  const name = normalize(values.name);
  const jersey = values.jerseyNumber.trim();

  if (!name) errors.name = "Isi nama pemain.";
  else if (name.length > PLAYER_NAME_MAX)
    errors.name = `Nama paling panjang ${PLAYER_NAME_MAX} huruf.`;
  else if (
    teammates.some((player) => player.name.toLowerCase() === name.toLowerCase())
  )
    errors.name =
      scope === "team"
        ? "Nama ini sudah ada di tim ini."
        : "Nama ini sudah ada di daftar pemain. Tambahkan pembeda, misalnya inisial.";

  if (jersey && (!/^\d+$/.test(jersey) || Number(jersey) > JERSEY_MAX))
    errors.jerseyNumber = `Nomor punggung berupa angka 0 sampai ${JERSEY_MAX}.`;

  if (values.status !== "aktif" && values.status !== "nonaktif")
    errors.status = "Pilih status pemain.";

  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : {
        ok: true,
        data: {
          name,
          jerseyNumber: jersey ? Number(jersey) : null,
          isActive: values.status === "aktif",
        },
      };
}
