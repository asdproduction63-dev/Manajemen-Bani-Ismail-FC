import "server-only";

import { headers } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";

import { getAuth } from "@/lib/auth";

/** id akun (pemain atau admin) yang sedang masuk, atau null. Dibaca sekali per permintaan. */
export const getMemberSession = cache(
  async (): Promise<{ userId: string } | null> => {
    await connection();
    try {
      const session = await getAuth().api.getSession({
        headers: await headers(),
        query: { disableRefresh: true },
      });
      return session ? { userId: session.user.id } : null;
    } catch (error) {
      console.error("Sesi pemain gagal dibaca", error);
      return null;
    }
  },
);
