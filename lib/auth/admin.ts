import "server-only";

export type AdminSession = { userId: string };

/**
 * Sesi admin untuk permintaan ini, atau null bila belum login.
 *
 * TODO: baca sesi Better Auth pada task autentikasi. Sampai itu ada, fungsi ini
 * selalu null sehingga semua API admin menolak permintaan.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  return null;
}
