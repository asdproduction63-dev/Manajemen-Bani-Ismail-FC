"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { SaveError } from "@/components/admin/save-error";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { useSave } from "@/components/admin/use-save";
import { TeamLabel } from "@/components/team-label";
import { sendAdmin, type SaveResult } from "@/lib/admin-api";
import type { WaitlistEntry } from "@/lib/db/queries/waitlist";
import { formatShortDay, formatTime } from "@/lib/format";
import type { Team } from "@/lib/types";

const selectClass =
  "min-h-11 w-full rounded-[4px] border-2 border-muted bg-white px-2 text-base text-ink hover:border-navy sm:w-56";

function who(entry: WaitlistEntry, teams: Map<number, Team>) {
  if (entry.playerName === null) return "Belum tersambung ke pemain";
  const team = entry.currentTeamId ? teams.get(entry.currentTeamId) : null;
  return `Pemain ${entry.playerName}, ${team ? team.name : "belum masuk tim liga"}`;
}

function WaitingRow({
  entry,
  teams,
  counts,
  onAction,
}: {
  entry: WaitlistEntry;
  teams: Team[];
  counts: Record<number, number>;
  onAction: (body: object, done: string) => Promise<SaveResult>;
}) {
  const { isSaving, failure, run } = useSave();
  const [choice, setChoice] = useState(
    entry.currentTeamId ? String(entry.currentTeamId) : "",
  );
  const [confirmReject, setConfirmReject] = useState(false);
  const teamById = new Map(teams.map((team) => [team.id, team]));
  const selectId = `tim-${entry.userId}`;
  const label = entry.playerName ?? entry.accountName;
  const moving =
    entry.currentTeamId !== null &&
    choice !== "" &&
    choice !== "cadangan" &&
    Number(choice) !== entry.currentTeamId;

  return (
    <li className="border-b border-line py-4">
      <p className="font-semibold break-words">
        {entry.accountName}{" "}
        <span className="font-normal text-muted">@{entry.username}</span>
      </p>
      <p className="text-sm text-muted">
        {who(entry, teamById)}. Daftar {formatShortDay(entry.signedUpAt)},{" "}
        {formatTime(entry.signedUpAt)}.
      </p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div>
          <label
            htmlFor={selectId}
            className="mb-1 block text-sm font-semibold"
          >
            Masukkan ke
          </label>
          <select
            id={selectId}
            value={choice}
            onChange={(event) => setChoice(event.target.value)}
            className={selectClass}
          >
            <option value="">Pilih tim</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name} ({counts[team.id] ?? 0} di susunan)
              </option>
            ))}
            {entry.currentTeamId === null ? (
              <option value="cadangan">
                Cadangan ({counts[0] ?? 0} di susunan)
              </option>
            ) : null}
          </select>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={isSaving || !choice}
            onClick={() =>
              run(() =>
                onAction(
                  { action: "setujui", userId: entry.userId, teamId: choice },
                  `${label} disetujui${choice === "cadangan" ? " sebagai cadangan" : ` masuk ${teamById.get(Number(choice))?.name ?? "tim"}`}.`,
                ),
              )
            }
            className={`${primaryButton} disabled:cursor-not-allowed`}
          >
            {isSaving ? "Menyimpan..." : "Setujui"}
          </button>
          {confirmReject ? (
            <span
              role="group"
              aria-label={`Tolak ${label}?`}
              className="flex flex-wrap items-center gap-3"
              onKeyDown={(event) => {
                if (event.key === "Escape") setConfirmReject(false);
              }}
            >
              <span className="font-semibold">
                Tolak dan hapus pendaftarannya?
              </span>
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmReject(false)}
                className={secondaryButton}
              >
                Tidak
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() =>
                  run(() =>
                    onAction(
                      { action: "tolak", userId: entry.userId },
                      `Pendaftaran ${label} ditolak.`,
                    ),
                  )
                }
                className={primaryButton}
              >
                Ya, tolak
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReject(true)}
              className={secondaryButton}
            >
              Tolak
            </button>
          )}
        </div>
      </div>
      {entry.playerId === null && choice ? (
        <p className="mt-2 text-sm text-muted">
          Akun ini belum tersambung ke pemain, jadi dibuatkan pemain baru
          bernama {entry.accountName} di daftar pemain.
        </p>
      ) : null}
      {moving ? (
        <p className="mt-2 text-sm text-muted">
          Tim berbeda dari timnya sekarang, jadi pemain ini dipindah lewat bursa
          transfer.
        </p>
      ) : null}
      <SaveError failure={failure} />
    </li>
  );
}

function ApprovedRow({
  entry,
  teams,
  onAction,
}: {
  entry: WaitlistEntry;
  teams: Map<number, Team>;
  onAction: (body: object, done: string) => Promise<SaveResult>;
}) {
  const { isSaving, failure, run } = useSave();
  const team = entry.assignedTeamId ? teams.get(entry.assignedTeamId) : null;
  const label = entry.playerName ?? entry.accountName;
  return (
    <li className="flex flex-col gap-2 border-b border-line py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-semibold break-words">{label}</p>
        <div className="text-sm text-muted">
          {team ? <TeamLabel team={team} /> : "Cadangan seluruh tim"}
        </div>
      </div>
      <button
        type="button"
        disabled={isSaving}
        onClick={() =>
          run(() =>
            onAction(
              { action: "batal", userId: entry.userId },
              `${label} dikembalikan ke daftar tunggu.`,
            ),
          )
        }
        className={`${secondaryButton} shrink-0`}
      >
        {isSaving ? "Menyimpan..." : "Kembalikan ke menunggu"}
      </button>
      <SaveError failure={failure} />
    </li>
  );
}

export function WaitlistManager({
  series,
  seriesList,
  teams,
  entries,
  counts,
}: {
  series: { id: number; title: string; dateLabel: string };
  seriesList: { id: number; title: string }[];
  teams: Team[];
  entries: WaitlistEntry[];
  counts: Record<number, number>;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const statusRef = useRef<HTMLParagraphElement>(null);
  const teamById = new Map(teams.map((team) => [team.id, team]));
  const waiting = entries.filter((entry) => entry.status === "waiting");
  const approved = entries.filter((entry) => entry.status !== "waiting");

  async function act(body: object, done: string): Promise<SaveResult> {
    const result = await sendAdmin(
      "POST",
      `series/${series.id}/daftar-tunggu`,
      body,
    );
    if (!result.ok) return result.failure;
    setMessage(done);
    router.refresh();
    statusRef.current?.focus();
    return null;
  }

  return (
    <>
      <h1 className="title-page">Daftar tunggu</h1>
      <p className="mt-2 max-w-prose text-lg text-muted">
        Pemain yang menekan Ikut series di Area pemain masuk ke sini. Pilih tim
        lalu Setujui; namanya langsung masuk susunan series dan tampil di
        Jadwal.
      </p>

      {seriesList.length > 1 ? (
        <nav aria-label="Pilih series" className="mt-6">
          <ul className="flex flex-wrap gap-2">
            {seriesList.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/admin/daftar-tunggu?series=${item.id}`}
                  aria-current={item.id === series.id ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-[4px] border-2 px-3 font-semibold active:opacity-70 ${
                    item.id === series.id
                      ? "border-navy bg-navy text-white"
                      : "border-line bg-white text-navy hover:border-navy"
                  }`}
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <p
        ref={statusRef}
        tabIndex={-1}
        role="status"
        className="my-4 min-h-6 font-semibold text-navy outline-none"
      >
        {message}
      </p>

      <h2 className="title-section">
        {series.title}, {series.dateLabel}
      </h2>

      <section aria-labelledby="judul-menunggu" className="mt-6">
        <h3
          id="judul-menunggu"
          className="border-b-2 border-navy pb-2 font-display text-2xl font-bold"
        >
          Menunggu persetujuan ({waiting.length})
        </h3>
        {waiting.length > 0 ? (
          <ul>
            {waiting.map((entry) => (
              <WaitingRow
                key={entry.userId}
                entry={entry}
                teams={teams}
                counts={counts}
                onAction={act}
              />
            ))}
          </ul>
        ) : (
          <p className="py-4 text-muted">
            Tidak ada yang menunggu. Pendaftar baru muncul di sini.
          </p>
        )}
      </section>

      <section aria-labelledby="judul-disetujui" className="mt-10">
        <h3
          id="judul-disetujui"
          className="border-b-2 border-navy pb-2 font-display text-2xl font-bold"
        >
          Sudah disetujui ({approved.length})
        </h3>
        {approved.length > 0 ? (
          <ul>
            {approved.map((entry) => (
              <ApprovedRow
                key={entry.userId}
                entry={entry}
                teams={teamById}
                onAction={act}
              />
            ))}
          </ul>
        ) : (
          <p className="py-4 text-muted">Belum ada yang disetujui.</p>
        )}
        <p className="mt-4 text-sm text-muted">
          Kapten, kiper, dan pemain yang tidak mendaftar lewat situs diatur di{" "}
          <Link
            href="/admin/series"
            className="font-semibold text-navy underline underline-offset-4"
          >
            Series, tombol Susunan
          </Link>
          .
        </p>
      </section>
    </>
  );
}
