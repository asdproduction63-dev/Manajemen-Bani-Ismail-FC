import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { BillCard } from "@/components/patungan/bill-card";
import { PaymentProgress } from "@/components/patungan/payment-progress";
import { RefreshOnReturn } from "@/components/refresh-on-return";
import { isActiveBill, sortBills, summarizeShares } from "@/lib/bills";
import { getBills } from "@/lib/data/bills";
import { getMatch } from "@/lib/data/league";
import { todayInJakarta } from "@/lib/format";

export const metadata: Metadata = { title: "Uang patungan" };

const sectionTitle =
  "mb-4 font-display text-3xl font-bold leading-none text-navy sm:text-4xl";

async function BillsContent() {
  // Data dan tanggal hari ini dibaca saat permintaan masuk, bukan saat build.
  await connection();
  const bills = sortBills(await getBills());
  const today = todayInJakarta();

  if (bills.length === 0) {
    return (
      <div className="mt-8 border-y border-line py-6">
        <p className="font-semibold">Belum ada tagihan patungan.</p>
        <p className="mt-1 text-muted">
          Tagihan muncul di sini setelah admin membuatnya.
        </p>
      </div>
    );
  }

  const matches = new Map(
    await Promise.all(
      bills.map(
        async ({ id, matchId }) =>
          [id, matchId ? await getMatch(String(matchId)) : null] as const,
      ),
    ),
  );
  const active = bills.filter(isActiveBill);
  const activeShares = active.flatMap((bill) => bill.shares);
  const done = bills.filter((bill) => !isActiveBill(bill));

  return (
    <>
      {activeShares.length > 0 ? (
        <section
          aria-label="Total tagihan aktif"
          className="mt-6 rounded-[4px] bg-navy p-5 text-white sm:p-8"
        >
          <PaymentProgress
            tone="navy"
            summary={summarizeShares(activeShares)}
          />
        </section>
      ) : null}

      <section aria-labelledby="judul-aktif" className="mt-10">
        <h2 id="judul-aktif" className={sectionTitle}>
          Tagihan aktif
        </h2>
        {active.length > 0 ? (
          active.map((bill) => (
            <BillCard
              key={bill.id}
              bill={bill}
              match={matches.get(bill.id) ?? null}
              today={today}
            />
          ))
        ) : (
          <p className="border-y border-line py-6 text-muted">
            Tidak ada tagihan yang perlu dibayar sekarang.
          </p>
        )}
      </section>

      {done.length > 0 ? (
        <section aria-labelledby="judul-selesai" className="mt-10">
          <h2 id="judul-selesai" className={sectionTitle}>
            Sudah selesai
          </h2>
          {done.map((bill) => (
            <BillCard
              key={bill.id}
              bill={bill}
              match={matches.get(bill.id) ?? null}
              today={today}
            />
          ))}
        </section>
      ) : null}
    </>
  );
}

export default function BillsPage() {
  return (
    <>
      <RefreshOnReturn />
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="font-display text-5xl leading-none font-bold text-navy sm:text-6xl">
          Uang patungan
        </h1>
        <p className="mt-2 max-w-prose text-lg text-muted">
          Siapa yang sudah bayar dan berapa yang masih kurang. Bayar lewat
          transfer ke pengelola, lalu admin menandainya lunas.
        </p>
        <Suspense
          fallback={
            <div role="status" className="mt-6">
              <p className="sr-only">Memuat tagihan patungan</p>
              <div aria-hidden="true" className="space-y-4">
                <div className="h-28 rounded-[4px] bg-navy" />
                <div className="h-40 rounded-[4px] bg-tint" />
                <div className="h-40 rounded-[4px] bg-tint" />
              </div>
            </div>
          }
        >
          <BillsContent />
        </Suspense>
      </div>
    </>
  );
}
