import { connection } from "next/server";

import { summarizeShares } from "@/lib/bills";
import { getBill } from "@/lib/data/bills";
import { getMatch } from "@/lib/data/league";

/**
 * GET /api/patungan/<id> → satu tagihan: status dan waktu bayar tiap peserta,
 * ringkasan terkumpul, serta laga terkait bila ada.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/patungan/[id]">,
) {
  // Jangan dirender saat build: datanya ada di database, bukan di kode.
  await connection();
  const { id } = await params;

  try {
    const bill = await getBill(id);
    if (!bill) {
      return Response.json(
        { error: "Tagihan tidak ditemukan." },
        { status: 404 },
      );
    }
    return Response.json({
      bill,
      summary: summarizeShares(bill.shares),
      match: bill.matchId ? await getMatch(String(bill.matchId)) : null,
    });
  } catch (error) {
    console.error("GET /api/patungan/[id] gagal", error);
    return Response.json(
      { error: "Tagihan sedang tidak bisa dimuat." },
      { status: 500 },
    );
  }
}
