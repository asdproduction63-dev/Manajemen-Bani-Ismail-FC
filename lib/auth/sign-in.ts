import "server-only";

import { getAuth } from "@/lib/auth";
import { applyAuthCookies, postAuth } from "@/lib/auth/request";

export type SignInResult =
  | "admin"
  /** Akun sah tetapi bukan admin; tidak diberi sesi. */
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

    const { token, user } = (await response.json()) as {
      token: string;
      user: { role?: string };
    };
    if (user.role !== "admin") {
      const { internalAdapter } = await getAuth().$context;
      await internalAdapter.deleteSession(token);
      return "member";
    }
    await applyAuthCookies(response);
    return "admin";
  } catch (error) {
    console.error("Masuk admin gagal", error);
    return "failed";
  }
}

/** Mencabut sesi di database dan menghapus kukinya. */
export async function signOut() {
  const response = await postAuth("sign-out", {});
  if (!response.ok) throw new Error(`Keluar gagal (${response.status})`);
  await applyAuthCookies(response);
}
