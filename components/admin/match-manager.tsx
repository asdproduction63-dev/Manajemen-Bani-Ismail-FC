"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { AdminMatchRow } from "@/components/admin/admin-match-row";
import { ManagerHeader } from "@/components/admin/manager-header";
import { MatchForm } from "@/components/admin/match-form";
import { ScoreForm, type ScoreFormValues } from "@/components/admin/score-form";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { useServerData } from "@/components/admin/use-save";
import { sendAdmin, type SaveResult } from "@/lib/admin-api";
import type { MatchFormValues } from "@/lib/match-form";
import { groupByDay, groupForAdmin } from "@/lib/match-groups";
import { matchOutcome } from "@/lib/match-status";
import type { Transfer } from "@/lib/transfers";
import type { GoalInput } from "@/lib/match-goals";
import type {
  AdminMatch,
  Match,
  MatchGoal,
  SquadPlayer,
  Team,
} from "@/lib/types";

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
  players,
  transfers,
  initialGoals,
  seasonName,
  now,
}: {
  initialMatches: AdminMatch[];
  teams: Team[];
  players: SquadPlayer[];
  transfers: Transfer[];
  initialGoals: MatchGoal[];
  seasonName: string;
  /** Waktu server saat halaman dibuka, ISO 8601. */
  now: string;
}) {
  const {
    data: matches,
    setData: setMatches,
    refresh,
  } = useServerData(initialMatches);
  const { data: goals, setData: setGoals } = useServerData(initialGoals);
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

  async function saveSchedule(values: MatchFormValues): Promise<SaveResult> {
    const result = await sendAdmin<{ match: AdminMatch }>(
      editedMatch ? "PUT" : "POST",
      editedMatch ? `pertandingan/${editedMatch.id}` : "pertandingan",
      values,
    );
    if (!result.ok) return result.failure;
    const { match } = result.data;
    setMatches((current) => [
      ...current.filter(({ id }) => id !== match.id),
      match,
    ]);
    refresh();
    finish(
      `${matchName(match)} ${
        editedMatch === null
          ? "dijadwalkan"
          : match.status === "cancelled"
            ? "dibatalkan"
            : "diperbarui"
      }.`,
    );
    return null;
  }

  async function saveScore(
    target: AdminMatch,
    values: ScoreFormValues,
    matchGoals: GoalInput[],
  ): Promise<SaveResult> {
    const result = await sendAdmin<{ match: Match; goals: MatchGoal[] }>(
      "PUT",
      `pertandingan/${target.id}/skor`,
      { ...values, goals: matchGoals },
    );
    if (!result.ok) return result.failure;
    setGoals((current) => [
      ...current.filter(({ matchId }) => matchId !== target.id),
      ...result.data.goals,
    ]);
    const saved = { ...target, ...result.data.match };
    setMatches((current) =>
      current.map((match) => (match.id === saved.id ? saved : match)),
    );
    refresh();
    finish(`${matchName(saved)}: ${matchOutcome(saved)}.`);
    return null;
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
          players={players}
          transfers={transfers}
          goals={goals.filter(({ matchId }) => matchId === editedMatch.id)}
          onSave={(values, matchGoals) =>
            saveScore(editedMatch, values, matchGoals)
          }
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
              <h2 id={`grup-${group.key}`} className="title-section">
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
