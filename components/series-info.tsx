import Link from "next/link";

import { TeamLabel } from "@/components/team-label";
import { VenueMap } from "@/components/venue-map";
import { formatLongDay, formatRupiah, formatTime } from "@/lib/format";
import {
  groupLineup,
  ROLE_LABEL,
  whatsappHref,
  type LineupEntry,
  type SeriesBoard,
} from "@/lib/series";

const linkClass =
  "inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4";

function timeRange({
  startAt,
  endAt,
}: {
  startAt: string;
  endAt: string | null;
}) {
  return `${formatTime(startAt)}${endAt ? `–${formatTime(endAt)}` : ""} WIB`;
}

function EntryName({ entry }: { entry: LineupEntry }) {
  const tags = [
    entry.role !== "player" ? ROLE_LABEL[entry.role] : null,
    entry.isKeeper ? "Kiper" : null,
  ].filter(Boolean);
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-line py-2">
      <span className="break-words">{entry.name}</span>
      {tags.length > 0 ? (
        <span className="text-sm font-semibold text-muted">
          {tags.join(", ")}
        </span>
      ) : null}
    </li>
  );
}

/** Info lengkap satu series: jam, lokasi, HTM, susunan tim, cara bayar, catatan. */
export function SeriesInfoSection({ board }: { board: SeriesBoard }) {
  const { series, teams, kickoffAt, signups } = board;
  const { squads, reserves } = groupLineup(series.lineup, teams);
  const facts = [
    { label: "Tanggal", value: formatLongDay(series.startAt) },
    { label: "Jam lapangan", value: timeRange(series) },
    ...(kickoffAt
      ? [{ label: "Kick off", value: `${formatTime(kickoffAt)} WIB` }]
      : []),
  ];
  const fees = [
    series.feePlayer != null
      ? `Pemain ${formatRupiah(series.feePlayer)}`
      : null,
    series.feeKeeper != null ? `Kiper ${formatRupiah(series.feeKeeper)}` : null,
  ].filter(Boolean);

  return (
    <section
      id="info-series"
      aria-labelledby="judul-info-series"
      className="scroll-mt-24 border-y-2 border-navy py-6"
    >
      <p className="font-semibold text-muted">Info series berikutnya</p>
      <h2 id="judul-info-series" className="title-section">
        {series.title}
      </h2>

      <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
        {series.venue || series.mapsUrl ? (
          <div>
            <dt className="text-sm text-muted">Lokasi</dt>
            <dd>
              {series.venue ? (
                <span className="block font-semibold">{series.venue}</span>
              ) : null}
              {series.venueAddress ? (
                <span className="block text-sm">{series.venueAddress}</span>
              ) : null}
              {series.mapsUrl ? (
                <a
                  href={series.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  Buka lokasi di Google Maps
                  <span className="sr-only"> (tab baru)</span>
                </a>
              ) : null}
            </dd>
          </div>
        ) : null}
        {fees.length > 0 ? (
          <div>
            <dt className="text-sm text-muted">HTM</dt>
            <dd className="font-semibold">
              {fees.map((fee) => (
                <span key={fee} className="block">
                  {fee}
                </span>
              ))}
            </dd>
          </div>
        ) : null}
      </dl>

      <VenueMap series={series} />

      <h3 className="mt-8 font-display text-2xl font-bold">
        Daftar ikut ({signups.length})
      </h3>
      {signups.length > 0 ? (
        <ol className="mt-2 list-decimal columns-1 pl-6 sm:columns-2">
          {signups.map((name, index) => (
            <li key={`${name}-${index}`} className="py-0.5">
              {name}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-muted">Belum ada yang mendaftar lewat situs.</p>
      )}
      <Link href="/pemain" className={linkClass}>
        Ikut atau tarik nama di Area pemain
      </Link>

      <h3 className="mt-8 font-display text-2xl font-bold">Susunan tim</h3>
      {squads.length > 0 ? (
        <div className="mt-3 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {squads.map(({ team, entries }) => (
            <section key={team.id} aria-label={team.name}>
              <h4 className="border-b-2 border-navy pb-1 font-semibold">
                <TeamLabel team={team} />
              </h4>
              <ul>
                {entries.map((entry) => (
                  <EntryName key={entry.playerId ?? entry.name} entry={entry} />
                ))}
              </ul>
            </section>
          ))}
          {reserves.length > 0 ? (
            <section aria-label="Cadangan seluruh tim">
              <h4 className="border-b-2 border-navy pb-1 font-semibold">
                Cadangan seluruh tim
              </h4>
              <ul>
                {reserves.map((entry) => (
                  <EntryName key={entry.name} entry={entry} />
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : (
        <p className="mt-2 text-muted">
          Susunan tim belum diumumkan. Admin mengisinya di halaman admin Series.
        </p>
      )}

      {series.paymentInfo || series.contactWhatsapp ? (
        <>
          <h3 className="mt-8 font-display text-2xl font-bold">
            Pembayaran HTM
          </h3>
          {series.paymentInfo ? (
            <p className="mt-2 max-w-prose whitespace-pre-line">
              {series.paymentInfo}
            </p>
          ) : null}
          {series.contactWhatsapp ? (
            <a
              href={whatsappHref(series.contactWhatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-11 items-center rounded-[4px] border-2 border-navy bg-navy px-4 font-semibold text-white hover:bg-ink active:opacity-80"
            >
              Kirim bukti transfer
              {series.contactName ? ` ke ${series.contactName}` : ""} lewat
              WhatsApp
              <span className="sr-only"> (tab baru)</span>
            </a>
          ) : null}
        </>
      ) : null}

      {series.notes ? (
        <>
          <h3 className="mt-8 font-display text-2xl font-bold">Catatan</h3>
          <p className="mt-2 max-w-prose whitespace-pre-line">{series.notes}</p>
        </>
      ) : null}
    </section>
  );
}

/** Ringkasan di beranda yang menautkan ke info lengkap di halaman jadwal. */
export function SeriesTeaser({ board }: { board: SeriesBoard }) {
  const { series, kickoffAt } = board;
  const parts = [
    formatLongDay(series.startAt),
    series.venue,
    kickoffAt ? `kick off ${formatTime(kickoffAt)} WIB` : timeRange(series),
  ].filter(Boolean);
  return (
    <section
      aria-labelledby="judul-series-berikutnya"
      className="mx-auto max-w-6xl px-4 pt-8 sm:px-6"
    >
      <div className="border-y-2 border-navy py-4">
        <h2 id="judul-series-berikutnya" className="title-section">
          {series.title}
        </h2>
        <p className="mt-1">{parts.join(", ")}</p>
        <Link href="/jadwal#info-series" className={linkClass}>
          Lihat susunan tim, HTM, dan lokasi
        </Link>
      </div>
    </section>
  );
}
