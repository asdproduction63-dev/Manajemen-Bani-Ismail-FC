import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/page-skeleton";
import { PaymentBadge } from "@/components/patungan/payment-badge";
import { PaymentProgress } from "@/components/patungan/payment-progress";
import { RefreshOnReturn } from "@/components/refresh-on-return";
import { ShareList } from "@/components/patungan/share-list";
import {
  CLOSED_NOTE,
  isOverdue,
  shareRange,
  summarizeShares,
} from "@/lib/bills";
import { getBill } from "@/lib/data/bills";
import { getMatch } from "@/lib/data/league";
import {
  formatDate,
  formatRupiah,
  formatShortDay,
  todayInJakarta,
} from "@/lib/format";

const sectionTitle =
  "mb-4 font-display text-3xl font-bold leading-none text-navy sm:text-4xl";

export async function generateMetadata({
  params,
}: PageProps<"/patungan/[id]">): Promise<Metadata> {
  const bill = await getBill((await params).id);
  return { title: bill?.title ?? "Tagihan tidak ditemukan" };
}

async function BillDetail({ id }: { id: string }) {
  await connection();
  const bill = await getBill(id);
  if (!bill) notFound();

  const match = bill.matchId ? await getMatch(String(bill.matchId)) : null;
  const summary = summarizeShares(bill.shares);
  const range = shareRange(bill.shares);
  const unit = bill.splitMethod === "per_team" ? "tim" : "orang";

  return (
    <>
      <section className="bg-navy text-white">
        <div className="mx-auto max-w-4xl px-4 pt-1 pb-8 sm:px-6 sm:pb-12">
          <Link
            href="/patungan"
            className="-ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-semibold text-ondark underline-offset-4 hover:underline"
          >
            <span aria-hidden="true">←</span> Semua tagihan
          </Link>
          <h1 className="mt-2 font-display text-4xl leading-none font-bold break-words sm:text-6xl">
            {bill.title}
          </h1>
          {bill.description ? (
            <p className="mt-2 max-w-prose text-lg text-ondark">
              {bill.description}
            </p>
          ) : null}
          {bill.shares.length > 0 ? (
            <div className="mt-6">
              <PaymentProgress summary={summary} tone="navy" />
            </div>
          ) : null}
          {bill.status === "closed" ? (
            <p className="mt-4 font-semibold">{CLOSED_NOTE}</p>
          ) : null}
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <section aria-labelledby="judul-info">
          <h2 id="judul-info" className={sectionTitle}>
            Info tagihan
          </h2>
          <dl className="max-w-xl border-t-2 border-navy *:grid *:grid-cols-[7rem_minmax(0,1fr)] *:items-center *:gap-4 *:border-b *:border-line *:py-3">
            <div>
              <dt className="text-muted">Status</dt>
              <dd>
                {bill.shares.length > 0 ? (
                  <PaymentBadge status={summary.status} />
                ) : (
                  "Menunggu peserta"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Per {unit}</dt>
              <dd className="font-semibold">
                {!range
                  ? "Belum ada peserta"
                  : range.min === range.max
                    ? formatRupiah(range.min)
                    : `${formatRupiah(range.min)} sampai ${formatRupiah(range.max)}`}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Batas waktu</dt>
              <dd className="font-semibold">
                {bill.dueDate ? formatDate(bill.dueDate) : "Tidak ada"}
                {isOverdue(bill, todayInJakarta()) ? " (sudah lewat)" : ""}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Untuk</dt>
              <dd className="font-semibold">
                {match ? (
                  <Link
                    href={`/pertandingan/${match.id}`}
                    className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 hover:decoration-4"
                  >
                    {match.homeTeam.name} lawan {match.awayTeam.name},{" "}
                    {formatShortDay(match.matchDate)}
                  </Link>
                ) : (
                  "Satu musim"
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="judul-peserta" className="mt-12">
          <h2 id="judul-peserta" className={sectionTitle}>
            {bill.shares.length > 0
              ? `${summary.paidCount} dari ${summary.count} ${unit} sudah bayar`
              : "Peserta"}
          </h2>
          {bill.shares.length > 0 ? (
            <div className="border-t-2 border-navy">
              <ShareList shares={bill.shares} showPayment />
            </div>
          ) : (
            <p className="border-y border-line py-6 text-muted">
              Admin belum memilih peserta untuk tagihan ini.
            </p>
          )}
        </section>
      </div>
    </>
  );
}

export default function BillPage({ params }: PageProps<"/patungan/[id]">) {
  return (
    <>
      <RefreshOnReturn />
      <Suspense fallback={<PageSkeleton label="Memuat detail tagihan" />}>
        {params.then(({ id }) => (
          <BillDetail id={id} />
        ))}
      </Suspense>
    </>
  );
}
