import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { keluar } from "@/app/pemain/actions";
import { secondaryButton } from "@/components/admin/styles";
import {
  ClaimForm,
  HomeForm,
  SignupToggle,
} from "@/components/pemain/member-forms";
import { VenueMap } from "@/components/venue-map";
import { getMemberSession } from "@/lib/auth/member";
import { getNextSeries } from "@/lib/data/series";
import { getDb } from "@/lib/db";
import { findMemberProfile } from "@/lib/db/mutations/members";
import { queryClaimablePlayers } from "@/lib/db/queries/members";
import { querySignups } from "@/lib/db/queries/signups";
import { distanceKm, formatKm, formatPoint } from "@/lib/geo";
import { formatLongDay, formatTime, todayInJakarta } from "@/lib/format";
import { withdrawDeadline } from "@/lib/series";

export const metadata: Metadata = {
  title: "Area pemain",
  robots: { index: false, follow: false },
};

const linkClass =
  "inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4";

function SignedOut() {
  return (
    <div className="mt-8 border-y-2 border-navy py-6">
      <h2 className="title-section">Masuk dulu</h2>
      <p className="mt-2 max-w-prose">
        Dengan akun pemain kamu bisa ikut series, menarik nama sebelum Sabtu
        07.00 WIB, dan melihat jarak dari rumah ke lapangan.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          href="/masuk"
          className="inline-flex min-h-11 items-center rounded-[4px] border-2 border-navy bg-navy px-4 font-semibold text-white hover:bg-ink active:opacity-80"
        >
          Masuk
        </Link>
        <Link
          href="/daftar"
          className={`${secondaryButton} inline-flex items-center`}
        >
          Daftar akun pemain
        </Link>
      </div>
    </div>
  );
}

async function MemberContent() {
  await connection();
  const session = await getMemberSession();
  if (!session) return <SignedOut />;
  const db = getDb();
  const profile = await findMemberProfile(db, session.userId);
  if (!profile) return <SignedOut />;

  const now = new Date();
  const [board, claimable] = await Promise.all([
    getNextSeries(todayInJakarta(now)),
    queryClaimablePlayers(db, profile.userId),
  ]);
  const signups = board ? await querySignups(db, board.series.id) : [];
  const joined = signups.some(({ userId }) => userId === profile.userId);
  const player = claimable.find(({ id }) => id === profile.playerId) ?? null;

  const series = board?.series ?? null;
  const placed =
    series && profile.playerId !== null
      ? series.lineup.find((entry) => entry.playerId === profile.playerId)
      : undefined;
  const placedTeam = placed?.teamId
    ? board?.teams.find((team) => team.id === placed.teamId)
    : null;
  const status = !joined
    ? placed
      ? "Admin sudah memasukkanmu ke susunan series ini."
      : "Kamu belum ada di daftar ikut series ini."
    : placed
      ? placedTeam
        ? `Disetujui admin: kamu main di ${placedTeam.name}.`
        : "Disetujui admin: kamu cadangan seluruh tim."
      : "Sudah daftar. Menunggu admin memasukkanmu ke tim.";
  const deadline = series ? withdrawDeadline(series.playDate) : null;
  const canJoin = series ? now < new Date(series.startAt) : false;
  const canLeave = deadline ? now < new Date(deadline) : false;
  const distance =
    series?.venuePoint && profile.home
      ? distanceKm(profile.home, series.venuePoint)
      : null;

  return (
    <>
      <p className="mt-2 text-lg">
        Halo, <span className="font-semibold">{profile.name}</span>
        {player ? ` (${player.name}, ${player.teamName})` : ""}.
      </p>

      <section
        aria-labelledby="judul-series"
        className="mt-8 border-y-2 border-navy py-6"
      >
        {series ? (
          <>
            <p className="font-semibold text-muted">Series berikutnya</p>
            <h2 id="judul-series" className="title-section">
              {series.title}
            </h2>
            <p className="mt-1">
              {formatLongDay(series.startAt)}, {formatTime(series.startAt)}
              {series.endAt ? `–${formatTime(series.endAt)}` : ""} WIB
              {series.venue ? `, ${series.venue}` : ""}
            </p>
            <p className="mt-3 font-semibold">{status}</p>
            {deadline ? (
              <p className="text-sm text-muted">
                Batas tarik nama: {formatLongDay(deadline)},{" "}
                {formatTime(deadline)} WIB.
                {canLeave
                  ? ""
                  : " Sudah lewat, hubungi admin bila berhalangan."}
              </p>
            ) : null}
            <SignupToggle
              seriesId={series.id}
              joined={joined}
              canJoin={canJoin}
              canLeave={canLeave}
            />

            <h3 className="mt-6 font-semibold">
              Yang sudah daftar ({signups.length})
            </h3>
            {signups.length > 0 ? (
              <ol className="mt-1 list-decimal pl-6">
                {signups.map((signup) => (
                  <li key={signup.userId} className="py-0.5">
                    {signup.name}
                    {signup.teamName ? (
                      <span className="text-muted">, {signup.teamName}</span>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-muted">Belum ada. Jadilah yang pertama.</p>
            )}
            <Link href="/jadwal#info-series" className={linkClass}>
              Lihat susunan tim, HTM, dan catatan
            </Link>
          </>
        ) : (
          <>
            <h2 id="judul-series" className="title-section">
              Belum ada series berikutnya
            </h2>
            <p className="mt-2 text-muted">
              Tombol ikut muncul di sini setelah admin mengisi info series.
            </p>
          </>
        )}
      </section>

      <section aria-labelledby="judul-jarak" className="mt-8">
        <h2 id="judul-jarak" className="title-section">
          Jarak ke lapangan
        </h2>
        {distance !== null ? (
          <p className="mt-2 text-lg">
            Sekitar <span className="font-bold">{formatKm(distance)}</span>{" "}
            garis lurus dari rumah. Jarak jalan biasanya lebih jauh; lihat
            rutenya di bawah.
          </p>
        ) : !profile.home ? (
          <p className="mt-2 max-w-prose text-muted">
            Simpan titik rumah dulu untuk melihat jaraknya.
          </p>
        ) : series && !series.venuePoint ? (
          <p className="mt-2 max-w-prose text-muted">
            Titik lapangan belum diisi admin, jadi jarak garis lurus belum bisa
            dihitung. Rute di Google Maps tetap bisa dibuka.
          </p>
        ) : null}
        {series ? <VenueMap series={series} origin={profile.home} /> : null}
        <HomeForm initial={profile.home ? formatPoint(profile.home) : ""} />
      </section>

      <section
        aria-labelledby="judul-akun"
        className="mt-8 border-t border-line pt-6"
      >
        <h2 id="judul-akun" className="title-section">
          Akun
        </h2>
        <p className="mt-1 text-muted">Nama pengguna: {profile.username}</p>
        <ClaimForm players={claimable} current={profile.playerId} />
        <form action={keluar} className="mt-6">
          <button type="submit" className={secondaryButton}>
            Keluar
          </button>
        </form>
      </section>
    </>
  );
}

export default function MemberPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="title-page">Area pemain</h1>
      <Suspense
        fallback={
          <div role="status" className="mt-8">
            <p className="sr-only">Memuat area pemain</p>
            <div aria-hidden="true" className="space-y-4">
              <div className="h-8 w-64 bone" />
              <div className="h-40 bone" />
              <div className="h-40 bone" />
            </div>
          </div>
        }
      >
        <MemberContent />
      </Suspense>
    </div>
  );
}
