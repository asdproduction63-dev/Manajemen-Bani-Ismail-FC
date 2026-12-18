import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { MatchCard } from "@/components/match-card";
import { MatchFaceOff } from "@/components/match-face-off";
import { MatchScorers } from "@/components/match-scorers";
import { PageSkeleton } from "@/components/page-skeleton";
import { StatusBadge } from "@/components/status-badge";
import { getMatch, getMatchDetail } from "@/lib/data/league";
import { formatDay, formatTime } from "@/lib/format";
import { matchOutcome } from "@/lib/match-status";
import type { MatchStatus } from "@/lib/types";

/** Kalimat lengkap untuk baris info; badge memakai label pendek. */
const STATUS_DESCRIPTION: Record<MatchStatus, string> = {
  scheduled: "Belum dimainkan",
  live: "Sedang berlangsung",
  finished: "Selesai",
  cancelled: "Dibatalkan, skor tidak dihitung",
};

export async function generateMetadata({
  params,
}: PageProps<"/pertandingan/[id]">): Promise<Metadata> {
  const match = await getMatch((await params).id);
  return {
    title: match
      ? `${match.homeTeam.name} lawan ${match.awayTeam.name}`
      : "Pertandingan tidak ditemukan",
  };
}

async function MatchDetail({ id }: { id: string }) {
  await connection();
  const detail = await getMatchDetail(id);
  if (!detail) notFound();
  const { match, seasonName, notes, meetings } = detail;

  const outcome = matchOutcome(match);
  // Laga yang sudah berakhir (selesai atau batal) kembali ke daftar hasil.
  const back =
    match.status === "finished" || match.status === "cancelled"
      ? { href: "/hasil", label: "Semua hasil" }
      : { href: "/jadwal", label: "Semua jadwal" };

  const details = [
    { label: "Status", value: STATUS_DESCRIPTION[match.status] },
    { label: "Musim", value: seasonName },
    { label: "Tanggal", value: formatDay(match.matchDate) },
    { label: "Jam", value: `${formatTime(match.matchDate)} WIB` },
    { label: "Lokasi", value: match.venue ?? "Belum ditentukan" },
    ...(notes ? [{ label: "Catatan", value: notes }] : []),
  ];

  return (
    <>
      <section className="hero-cut bg-navy pb-7 text-white sm:pb-12">
        <div className="mx-auto max-w-6xl px-4 pt-1 pb-5 sm:px-6 sm:pb-8">
          <Link
            href={back.href}
            className="-ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-semibold text-ondark underline-offset-4 hover:underline"
          >
            <span aria-hidden="true">←</span> {back.label}
          </Link>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h1 className="text-lg font-semibold">
              {match.homeTeam.name} lawan {match.awayTeam.name}
            </h1>
            <StatusBadge status={match.status} tone="dark" />
          </div>
          <div className="mt-3">
            <MatchFaceOff match={match} tone="navy" linkTeams />
          </div>
          {outcome ? (
            <p className="mt-3 text-center font-display text-xl font-semibold">
              {outcome}
            </p>
          ) : null}
          <MatchScorers match={match} goals={detail.goals} />
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <h2 className="mb-4 title-section">Info pertandingan</h2>
        <dl className="max-w-xl border-t-2 border-navy">
          {details.map(({ label, value }) => (
            <div
              key={label}
              className="grid grid-cols-[7rem_minmax(0,1fr)] gap-4 border-b border-line py-3"
            >
              <dt className="text-muted">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-12 mb-4 title-section">Pertemuan musim ini</h2>
        {meetings.length > 0 ? (
          <ul className="max-w-3xl border-t-2 border-navy">
            {meetings.map((meeting) => (
              <li key={meeting.id} className="border-b border-line">
                <MatchCard match={meeting} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="max-w-xl border-y border-line py-4 text-muted">
            Ini satu-satunya laga {match.homeTeam.name} lawan{" "}
            {match.awayTeam.name} di musim ini.
          </p>
        )}
      </div>
    </>
  );
}

export default function MatchPage({ params }: PageProps<"/pertandingan/[id]">) {
  return (
    <>
      <Suspense fallback={<PageSkeleton label="Memuat detail pertandingan" />}>
        {params.then(({ id }) => (
          <MatchDetail id={id} />
        ))}
      </Suspense>
    </>
  );
}
