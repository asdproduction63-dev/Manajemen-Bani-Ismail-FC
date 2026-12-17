import { asc, desc, eq, like } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

// Ekstensi .ts diperlukan karena berkas ini juga dijalankan langsung oleh Node.
import { billShares, bills, seasons, teams } from "./schema.ts";

/** Penanda judul, supaya tagihan contoh tidak pernah disangka asli. */
const SAMPLE_PREFIX = "Contoh: ";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Mengisi tiga tagihan contoh untuk musim aktif: lunas sebagian, belum ada yang
 * bayar dan lewat tenggat, serta lunas semua. Hanya untuk database uji.
 */
export async function seedBills(
  db: PgDatabase<PgQueryResultHKT>,
  now = new Date(),
): Promise<{ created: number } | { skipped: string }> {
  const [season] = await db
    .select({ id: seasons.id })
    .from(seasons)
    .where(eq(seasons.status, "active"))
    .orderBy(desc(seasons.startDate))
    .limit(1);
  if (!season) return { skipped: "Belum ada musim aktif." };

  const participants = await db
    .select({ id: teams.id })
    .from(teams)
    .orderBy(asc(teams.name));
  if (participants.length === 0) return { skipped: "Belum ada tim." };

  const existing = await db
    .select({ id: bills.id })
    .from(bills)
    .where(like(bills.title, `${SAMPLE_PREFIX}%`))
    .limit(1);
  if (existing.length > 0) return { skipped: "Tagihan contoh sudah ada." };

  const day = (offset: number) => new Date(now.getTime() + offset * DAY_MS);
  const samples = [
    {
      title: "biaya lapangan",
      amount: 150_000,
      dueIn: 7,
      paidCount: Math.floor(participants.length / 2),
      status: "open" as const,
    },
    {
      title: "iuran musim",
      amount: 500_000,
      dueIn: -3,
      paidCount: 0,
      status: "open" as const,
    },
    {
      title: "konsumsi",
      amount: 40_000,
      dueIn: -10,
      paidCount: participants.length,
      status: "closed" as const,
    },
  ];

  await db.transaction(async (tx) => {
    for (const sample of samples) {
      const [bill] = await tx
        .insert(bills)
        .values({
          seasonId: season.id,
          title: SAMPLE_PREFIX + sample.title,
          description: "Data contoh, bukan tagihan sungguhan.",
          totalAmount: sample.amount * participants.length,
          splitMethod: "per_team",
          dueDate: day(sample.dueIn).toISOString().slice(0, 10),
          status: sample.status,
        })
        .returning({ id: bills.id });
      await tx.insert(billShares).values(
        participants.map(({ id: teamId }, index) => {
          const paid = index < sample.paidCount;
          return {
            billId: bill.id,
            teamId,
            amount: sample.amount,
            status: paid ? ("paid" as const) : ("unpaid" as const),
            paidAt: paid ? day(-index - 1) : null,
          };
        }),
      );
    }
  });
  return { created: samples.length };
}
