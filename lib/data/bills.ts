import { cacheLife, cacheTag } from "next/cache";

import { BILLS_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { queryBills } from "@/lib/db/queries/bills";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import type { Bill } from "@/lib/types";

/** Tagihan musim aktif yang tampil untuk umum; yang dibatalkan admin tidak ikut. */
export async function getBills(): Promise<Bill[]> {
  "use cache";
  // STANDINGS_TAG ikut kedaluwarsa saat nama atau warna tim berubah.
  cacheTag(BILLS_TAG, STANDINGS_TAG);
  cacheLife("minutes");

  const db = getDb();
  const season = await findActiveSeason(db);
  return season ? queryBills(db, season.id) : [];
}

export async function getBill(id: string): Promise<Bill | null> {
  return (await getBills()).find((bill) => String(bill.id) === id) ?? null;
}
