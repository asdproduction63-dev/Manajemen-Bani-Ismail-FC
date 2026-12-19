import { parsePoint, type Point } from "@/lib/geo";
import { parseId } from "@/lib/id";

// Sama dengan aturan di lib/auth/save-account.ts; disalin supaya file ini aman dipakai di browser.
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
export const PASSWORD_MIN = 10;
export const DISPLAY_NAME_MAX = 80;
const PASSWORD_MAX = 128;

export type SignUpValues = {
  name: string;
  username: string;
  password: string;
  passwordAgain: string;
  /** id pemain, atau kosong bila namanya belum ada di daftar. */
  playerId: string;
};
export type SignUpErrors = Partial<Record<keyof SignUpValues, string>>;
export type SignUpInput = {
  name: string;
  username: string;
  password: string;
  playerId: number | null;
};

export function parseSignUp(
  values: SignUpValues,
): { ok: true; data: SignUpInput } | { ok: false; errors: SignUpErrors } {
  const errors: SignUpErrors = {};
  const name = values.name.trim().replace(/\s+/g, " ");
  const username = values.username.trim().toLowerCase();

  if (!name) errors.name = "Isi nama panggilan.";
  else if (name.length > DISPLAY_NAME_MAX)
    errors.name = `Nama paling panjang ${DISPLAY_NAME_MAX} huruf.`;

  if (username.length < USERNAME_MIN || username.length > USERNAME_MAX)
    errors.username = `Nama pengguna ${USERNAME_MIN} sampai ${USERNAME_MAX} karakter.`;
  else if (!/^[a-z0-9_.]+$/.test(username))
    errors.username =
      "Hanya huruf, angka, titik, dan garis bawah, tanpa spasi.";

  if (values.password.length < PASSWORD_MIN)
    errors.password = `Kata sandi minimal ${PASSWORD_MIN} karakter.`;
  else if (values.password.length > PASSWORD_MAX)
    errors.password = `Kata sandi paling panjang ${PASSWORD_MAX} karakter.`;
  else if (values.password !== values.passwordAgain)
    errors.passwordAgain = "Kata sandi kedua tidak sama.";

  const playerId = values.playerId ? parseId(values.playerId) : null;
  if (values.playerId && !playerId) errors.playerId = "Pilih nama dari daftar.";

  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : {
        ok: true,
        data: { name, username, password: values.password, playerId },
      };
}

/** Titik rumah dari isian; kosong berarti dihapus. */
export function parseHome(
  raw: string,
): { ok: true; point: Point | null } | { ok: false; error: string } {
  if (!raw.trim()) return { ok: true, point: null };
  const point = parsePoint(raw);
  return point
    ? { ok: true, point }
    : {
        ok: false,
        error:
          "Tulis koordinat, mis. -6.312345, 106.678901, atau pakai tombol lokasi saya.",
      };
}
