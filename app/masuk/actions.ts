"use server";

import { redirect } from "next/navigation";

import { findDemoRole, readDemoAccounts } from "@/lib/auth/demo";
import { startDemoSession } from "@/lib/auth/demo-session";
import { signIn, type SignInResult } from "@/lib/auth/sign-in";

export type LoginState = {
  username: string;
  /** Kesalahan yang menempel pada satu isian. */
  fieldErrors?: { username?: string; password?: string };
  /** Kesalahan untuk seluruh form, misalnya akun tidak cocok. */
  error?: string;
  /** Benar bila akunnya sah tetapi bukan admin. */
  isMember?: boolean;
};

const ERRORS = {
  invalid: "Nama pengguna atau kata sandi salah. Periksa lalu coba lagi.",
  limited: "Terlalu banyak percobaan. Tunggu satu menit, lalu coba lagi.",
  failed: "Login sedang bermasalah. Coba lagi sebentar lagi.",
} satisfies Partial<Record<SignInResult, string>>;

/** Selama DEMO_ACCOUNTS terisi (hanya `next dev`), akun dummy yang dipakai. */
async function authenticate(
  username: string,
  password: string,
): Promise<SignInResult> {
  const accounts = readDemoAccounts(process.env);
  if (!accounts) return signIn(username, password);
  const role = findDemoRole(accounts, username, password);
  if (role === "admin") await startDemoSession(username);
  return role ?? "invalid";
}

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!username || !password)
    return {
      username,
      fieldErrors: {
        username: username ? undefined : "Isi nama pengguna.",
        password: password ? undefined : "Isi kata sandi.",
      },
    };

  const result = await authenticate(username, password);
  if (result === "admin") redirect("/admin/pertandingan");
  if (result === "member") return { username, isMember: true };
  return { username, error: ERRORS[result] };
}
