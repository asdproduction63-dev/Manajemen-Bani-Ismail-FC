import { getAdminSession, type AdminSession } from "@/lib/auth/admin";

/**
 * Pembungkus API admin: menolak tanpa sesi sebelum apa pun dibaca, dan mengubah
 * galat tak terduga menjadi 500 tanpa membocorkan detailnya.
 */
export async function withAdmin(
  label: string,
  handler: (session: AdminSession) => Promise<Response>,
): Promise<Response> {
  try {
    const session = await getAdminSession();
    if (!session) {
      return Response.json(
        { error: "Masuk sebagai admin dulu." },
        { status: 401 },
      );
    }
    return await handler(session);
  } catch (error) {
    console.error(`${label} gagal`, error);
    return Response.json(
      { error: "Permintaan gagal diproses. Coba lagi." },
      { status: 500 },
    );
  }
}
