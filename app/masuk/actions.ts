"use server";

import { redirect } from "next/navigation";

import { findDemoRole, readDemoAccounts } from "@/lib/auth/demo";
import { startDemoSession } from "@/lib/auth/demo-session";

export type LoginState = {
  username: string;
  /** Kesalahan yang menempel pada satu isian. */
  fieldErrors?: { username?: string; password?: string };
  /** Kesalahan untuk seluruh form, misalnya akun tidak cocok. */
  error?: string;
  /** Benar bila akunnya sah tetapi bukan admin. */
  isMember?: boolean;
};

// TODO: ganti dengan Better Auth pada task backend login. Versi tiruan ini
// hanya mencocokkan akun dummy.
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

  const accounts = readDemoAccounts(process.env);
  if (!accounts)
    return { username, error: "Login belum tersedia di situs ini." };

  const role = findDemoRole(accounts, username, password);
  if (!role)
    return {
      username,
      error: "Nama pengguna atau kata sandi salah. Periksa lalu coba lagi.",
    };
  if (role === "member") return { username, isMember: true };
  await startDemoSession(username);
  redirect("/admin/pertandingan");
}
