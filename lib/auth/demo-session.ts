import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { readDemoAccounts } from "@/lib/auth/demo";

const COOKIE = "sesi-percobaan";
/** Tujuh hari, sama dengan bawaan Better Auth. */
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

/**
 * TODO: ganti isi berkas ini dengan sesi Better Auth pada task backend login.
 * Cookie ini tidak ditandatangani, jadi hanya menjaga tampilan saat
 * pengembangan. API admin tetap memakai `getAdminSession`.
 */
export async function startDemoSession(username: string) {
  (await cookies()).set(COOKIE, username.toLowerCase(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function endDemoSession() {
  (await cookies()).delete(COOKIE);
}

/** Nama admin yang sedang masuk, atau null. */
export async function getDemoAdmin(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  const account = readDemoAccounts(process.env)?.find(
    ({ username }) => username.toLowerCase() === value,
  );
  return account?.role === "admin" ? account.username : null;
}

/** Dipanggil di setiap halaman admin sebelum membaca data apa pun. */
export async function requireAdminPage(): Promise<string> {
  const admin = (await getDemoAdmin()) ?? redirect("/masuk");
  // Halaman admin memakai tanggal hari ini, jadi tidak boleh dirender di muka.
  await connection();
  return admin;
}
