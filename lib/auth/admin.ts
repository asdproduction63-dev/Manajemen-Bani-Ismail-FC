import "server-only";

import { headers } from "next/headers";

import { getAuth } from "@/lib/auth";

export type AdminSession = { userId: string };

/** Sesi admin untuk permintaan ini, atau null bila belum login atau bukan admin. */
export async function getAdminSession(): Promise<AdminSession | null> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  return session?.user.role === "admin" ? { userId: session.user.id } : null;
}
