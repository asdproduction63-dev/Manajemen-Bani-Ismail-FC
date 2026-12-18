import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { getAdminSession } from "@/lib/auth/admin";
import { readDemoAccounts } from "@/lib/auth/demo";
import { getDemoAdmin } from "@/lib/auth/demo-session";

/**
 * Nama admin yang sedang masuk, atau null. Dibaca sekali per permintaan walau
 * dipanggil dari layout dan halaman. Bila sesi gagal dibaca, akses ditolak.
 */
export const getPageAdmin = cache(async (): Promise<string | null> => {
  // Sesi dan tanggal hari ini baru diketahui saat ada permintaan.
  await connection();
  if (readDemoAccounts(process.env)) return getDemoAdmin();
  try {
    return (await getAdminSession())?.username ?? null;
  } catch (error) {
    console.error("Sesi admin gagal dibaca", error);
    return null;
  }
});

/** Dipanggil di setiap halaman admin sebelum membaca data apa pun. */
export async function requireAdminPage(): Promise<string> {
  return (await getPageAdmin()) ?? redirect("/masuk");
}
