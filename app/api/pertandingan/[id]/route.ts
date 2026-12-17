import { connection } from "next/server";

import { getMatchDetail } from "@/lib/data/league";

/**
 * GET /api/pertandingan/<id> → satu laga beserta musim, catatan panitia, dan
 * pertemuan lain kedua tim di musim yang sama.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/pertandingan/[id]">,
) {
  // Jangan dirender saat build: datanya ada di database, bukan di kode.
  await connection();
  const { id } = await params;

  try {
    const detail = await getMatchDetail(id);
    if (!detail) {
      return Response.json(
        { error: "Pertandingan tidak ditemukan." },
        { status: 404 },
      );
    }
    return Response.json(detail);
  } catch (error) {
    console.error("GET /api/pertandingan gagal", error);
    return Response.json(
      { error: "Pertandingan sedang tidak bisa dimuat." },
      { status: 500 },
    );
  }
}
