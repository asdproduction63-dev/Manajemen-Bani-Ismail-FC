import "server-only";

import { headers } from "next/headers";

import { getAuth } from "@/lib/auth";

export type AdminSession = { userId: string; username: string };

/** Sesi admin untuk permintaan ini, atau null bila belum login atau bukan admin. */
export async function getAdminSession(): Promise<AdminSession | null> {
  const session = await getAuth().api.getSession({
    headers: await headers(),
    // Kuki tidak bisa diperpanjang dari sini, jadi masa sesi tetap tujuh hari.
    query: { disableRefresh: true },
  });
  return session?.user.role === "admin"
    ? { userId: session.user.id, username: session.user.username ?? "" }
    : null;
}
