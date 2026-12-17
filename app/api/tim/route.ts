import { connection } from "next/server";

import { getTeams } from "@/lib/data/teams";

/** GET /api/tim → semua tim urut nama, untuk pilihan filter. */
export async function GET() {
  // Jangan dirender saat build: datanya ada di database, bukan di kode.
  await connection();

  try {
    return Response.json({ teams: await getTeams() });
  } catch (error) {
    console.error("GET /api/tim gagal", error);
    return Response.json(
      { error: "Daftar tim sedang tidak bisa dimuat." },
      { status: 500 },
    );
  }
}
