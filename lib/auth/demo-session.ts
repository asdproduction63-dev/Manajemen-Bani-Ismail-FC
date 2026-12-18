import "server-only";

import { cookies } from "next/headers";

import { readDemoAccounts } from "@/lib/auth/demo";

const COOKIE = "sesi-percobaan";
/** Tujuh hari, sama dengan bawaan Better Auth. */
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

/**
 * Sesi akun dummy selama pengembangan. Kukinya tidak ditandatangani dan tidak
 * diterima API admin.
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

/** Nama akun dummy admin yang sedang masuk, atau null. */
export async function getDemoAdmin(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  const account = readDemoAccounts(process.env)?.find(
    ({ username }) => username.toLowerCase() === value,
  );
  return account?.role === "admin" ? account.username : null;
}
