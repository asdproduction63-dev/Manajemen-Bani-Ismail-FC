import { connection } from "next/server";

import { isActiveBill, sortBills, summarizeShares } from "@/lib/bills";
import { getBills } from "@/lib/data/bills";

/**
 * GET /api/patungan → tagihan aktif musim berjalan (tenggat terdekat dulu),
 * masing-masing dengan peserta dan ringkasannya, plus total semuanya.
 */
export async function GET() {
  // Jangan dirender saat build: datanya ada di database, bukan di kode.
  await connection();

  try {
    const bills = sortBills((await getBills()).filter(isActiveBill));
    return Response.json({
      summary: summarizeShares(bills.flatMap((bill) => bill.shares)),
      bills: bills.map((bill) => ({
        ...bill,
        summary: summarizeShares(bill.shares),
      })),
    });
  } catch (error) {
    console.error("GET /api/patungan gagal", error);
    return Response.json(
      { error: "Daftar tagihan sedang tidak bisa dimuat." },
      { status: 500 },
    );
  }
}
