"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { AdminMatchRow } from "@/components/admin/admin-match-row";
import { ManagerHeader } from "@/components/admin/manager-header";
import { MatchForm } from "@/components/admin/match-form";
import { ScoreForm } from "@/components/admin/score-form";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import type { MatchFormData } from "@/lib/match-form";
import { groupByDay, groupForAdmin } from "@/lib/match-groups";
import type { MatchResultInput } from "@/lib/match-result";
import { matchOutcome } from "@/lib/match-status";
import type { AdminMatch, Team } from "@/lib/types";

const matchName = (match: { homeTeam: Team; awayTeam: Team }) =>
  `${match.homeTeam.name} lawan ${match.awayTeam.name}`;

const SCORE_ACTION = {
  scheduled: "Isi skor",
  live: "Ubah skor",
  finished: "Koreksi skor",
} as const;

type Editing = { form: "new" } | { form: "schedule" | "score"; id: number };

export function MatchManager({
  initialMatches,
  teams,
  seasonName,
  now,
}: {
  initialMatches: AdminMatch[];
  teams: Team[];
  seasonName: string;
  /** Waktu server saat halaman dibuka, ISO 8601. */
  now: string;
}) {
  // TODO: ganti state ini dengan Server Action pada task backend Panel Admin.
  const [matches, setMatches] = useState(initialMatches);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [message, setMessage] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const editedMatch =
    editing && "id" in editing
      ? (matches.find(({ id }) => id === editing.id) ?? null)
      : null;
  const groups = groupForAdmin(matches, new Date(now));

  function open(target: Editing) {
    setMessage("");
    setEditing(target);
  }

  function finish(text: string) {
    setEditing(null);
    setMessage(text);
    headingRef.current?.focus();
  }

  /** Kembali ke tombol asal, supaya admin tidak kehilangan posisi di daftar. */
  function cancel() {
    const origin = editing;
    flushSync(() => setEditing(null));
    const button =
      origin && "id" in origin
        ? document.getElementById(`${origin.form}-${origin.id}`)
        : null;
    if (button) {
      button.focus({ preventScroll: true });
      button.scrollIntoView({ block: "center" });
    } else headingRef.current?.focus();
  }

  function saveSchedule({ homeTeamId, awayTeamId, ...data }: MatchFormData) {
    const saved = {
      ...data,
      matchDate: new Date(data.matchDate).toISOString(),
      homeTeam: teams.find(({ id }) => id === homeTeamId)!,
      awayTeam: teams.find(({ id }) => id === awayTeamId)!,
      homeScore: null,
      awayScore: null,
    };
    setMatches((current) =>
      editedMatch === null
        ? [
            ...current,
            { ...saved, id: Math.max(0, ...current.map(({ id }) => id)) + 1 },
          ]
        : current.map((match) =>
            match.id === editedMatch.id ? { ...saved, id: match.id } : match,
          ),
    );
    finish(
      `${matchName(saved)} ${
        editedMatch === null
          ? "dijadwalkan"
          : saved.status === "cancelled"
            ? "dibatalkan"
            : "diperbarui"
      }.`,
    );
  }

  function saveScore({ matchId, ...result }: MatchResultInput) {
    const saved = { ...matches.find(({ id }) => id === matchId)!, ...result };
    setMatches((current) =>
      current.map((match) => (match.id === matchId ? saved : match)),
    );
    finish(`${matchName(saved)}: ${matchOutcome(saved)}.`);
  }

  return (
    <>
      <ManagerHeader
        ref={headingRef}
        title="Kelola pertandingan"
        addLabel="Tambah pertandingan"
        onAdd={editing === null ? () => open({ form: "new" }) : null}
        message={message}
      >
        <p className="mt-2 text-lg text-muted">{seasonName}</p>
      </ManagerHeader>

      {editing?.form === "score" && editedMatch ? (
        <ScoreForm
          key={editedMatch.id}
          match={editedMatch}
          teams={teams}
          matches={matches}
          now={now}
          onSave={saveScore}
          onCancel={cancel}
        />
      ) : editing !== null ? (
        <MatchForm
          key={editedMatch?.id ?? "new"}
          match={editedMatch}
          teams={teams}
          others={matches.filter(({ id }) => id !== editedMatch?.id)}
          onSave={saveSchedule}
          onCancel={cancel}
        />
      ) : groups.length > 0 ? (
        <div className="space-y-12">
          {groups.length > 1 ? (
            <nav aria-label="Kelompok pertandingan">
              <ul className="flex flex-wrap gap-x-6 border-y border-line">
                {groups.map((group) => (
                  <li key={group.key}>
                    <a
                      href={`#grup-${group.key}`}
                      className="flex min-h-11 items-center gap-2 font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4 active:opacity-70"
                    >
                      {group.label} ({group.matches.length})
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          {groups.map((group) => (
            <section key={group.key} aria-labelledby={`grup-${group.key}`}>
              <h2
                id={`grup-${group.key}`}
                className="font-display text-3xl leading-none font-bold text-navy sm:text-4xl"
              >
                {group.label}{" "}
                <span className="text-xl font-semibold text-muted">
                  {group.matches.length} laga
                </span>
              </h2>
              <div className="mt-4 space-y-6">
                {groupByDay(group.matches).map((day) => (
                  <div key={day.label}>
                    <h3 className="flex flex-wrap justify-between gap-x-4 border-b-2 border-navy pb-2 font-semibold">
                      <span>{day.label}</span>
                      {day.venue ? (
                        <span className="font-normal text-muted">
                          {day.venue}
                        </span>
                      ) : null}
                    </h3>
                    <ul>
                      {day.matches.map((match) => (
                        <AdminMatchRow
                          key={match.id}
                          match={match}
                          showVenue={!day.venue}
                          actions={
                            <>
                              {match.status !== "cancelled" ? (
                                <button
                                  id={`score-${match.id}`}
                                  type="button"
                                  onClick={() =>
                                    open({ form: "score", id: match.id })
                                  }
                                  aria-label={`${SCORE_ACTION[match.status]} ${matchName(match)}`}
                                  className={
                                    group.key === "waiting" ||
                                    group.key === "live"
                                      ? primaryButton
                                      : secondaryButton
                                  }
                                >
                                  {SCORE_ACTION[match.status]}
                                </button>
                              ) : null}
                              {match.status === "scheduled" ||
                              match.status === "cancelled" ? (
                                <button
                                  id={`schedule-${match.id}`}
                                  type="button"
                                  onClick={() =>
                                    open({ form: "schedule", id: match.id })
                                  }
                                  aria-label={`Ubah jadwal ${matchName(match)}`}
                                  className={secondaryButton}
                                >
                                  Ubah jadwal
                                </button>
                              ) : null}
                            </>
                          }
                        />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="border-y border-line py-6">
          <p className="font-semibold">Belum ada pertandingan di musim ini.</p>
          <p className="mt-1 text-muted">
            {teams.length < 2
              ? "Tambahkan minimal dua tim dulu di menu Tim."
              : "Pilih Tambah pertandingan untuk membuat jadwal pertama."}
          </p>
        </div>
      )}
    </>
  );
}
