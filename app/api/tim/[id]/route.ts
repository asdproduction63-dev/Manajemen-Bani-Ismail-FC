import { connection } from "next/server";

import { getTeamProfile } from "@/lib/data/league";

/**
 * GET /api/tim/<id> → posisi dan statistik tim di musim aktif, jadwal
 * berikutnya, dan hasil terakhir.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/tim/[id]">,
) {
  // Jangan dirender saat build: datanya ada di database, bukan di kode.
  await connection();
  const { id } = await params;

  try {
    const profile = await getTeamProfile(id);
    if (!profile) {
      return Response.json(
        { error: "Tim tidak ditemukan, atau belum ada musim aktif." },
        { status: 404 },
      );
    }
    return Response.json(profile);
  } catch (error) {
    console.error("GET /api/tim/[id] gagal", error);
    return Response.json(
      { error: "Data tim sedang tidak bisa dimuat." },
      { status: 500 },
    );
  }
}
