import "server-only";

import { applyAuthCookies, postAuth } from "@/lib/auth/request";

export type SignInResult =
  | "admin"
  /** Akun pemain; mendapat sesi untuk area pemain, tidak untuk admin. */
  | "member"
  | "invalid"
  | "limited"
  | "failed";

export async function signIn(
  username: string,
  password: string,
): Promise<SignInResult> {
  try {
    const response = await postAuth("sign-in/username", { username, password });
    if (response.status === 429) return "limited";
    if (response.status >= 500) return "failed";
    if (!response.ok) return "invalid";

    const { user } = (await response.json()) as { user: { role?: string } };
    await applyAuthCookies(response);
    return user.role === "admin" ? "admin" : "member";
  } catch (error) {
    console.error("Masuk gagal", error);
    return "failed";
  }
}

/** Mencabut sesi di database dan menghapus kukinya. */
export async function signOut() {
  const response = await postAuth("sign-out", {});
  if (!response.ok) throw new Error(`Keluar gagal (${response.status})`);
  await applyAuthCookies(response);
}
