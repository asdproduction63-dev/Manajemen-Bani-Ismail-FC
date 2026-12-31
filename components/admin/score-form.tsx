"use client";

import { useState } from "react";

import { Field } from "@/components/admin/field";
import {
  GoalPicker,
  MAX_GOAL_ROWS,
  toGoalRows,
  type GoalRow,
} from "@/components/admin/goal-picker";
import { SaveActions } from "@/components/admin/save-actions";
import { StandingsPreview } from "@/components/admin/standings-preview";
import { useAdminForm } from "@/components/admin/use-admin-form";
import type { SaveResult } from "@/lib/admin-api";
import { formatLongDay, formatTime } from "@/lib/format";
import type { GoalInput } from "@/lib/match-goals";
import { MAX_SCORE, validateMatchResult } from "@/lib/match-result";
import { matchOutcome, visibleScore } from "@/lib/match-status";
import { previewStandings } from "@/lib/standings-preview";
import { rosterAt, type Transfer } from "@/lib/transfers";
import type { Match, MatchGoal, SquadPlayer, Team } from "@/lib/types";

export type ScoreFormValues = {
  homeScore: string;
  awayScore: string;
  status: string;
};

export function ScoreForm({
  match,
  teams,
  matches,
  now,
  players,
  transfers,
  goals,
  onSave,
  onCancel,
}: {
  match: Match;
  teams: Team[];
  /** Semua laga musim ini, untuk menghitung klasemen. */
  matches: Match[];
  /** Waktu server saat halaman dibuka, ISO 8601. */
  now: string;
  /** Semua pemain; yang dipakai hanya pemain kedua tim. */
  players: SquadPlayer[];
  /** Riwayat pindah tim; pilihan pencetak gol mengikuti tim pada tanggal laga. */
  transfers: Transfer[];
  /** Gol yang sudah tercatat di laga ini. */
  goals: MatchGoal[];
  onSave: (values: ScoreFormValues, goals: GoalInput[]) => Promise<SaveResult>;
  onCancel: () => void;
}) {
  const saved = visibleScore(match);
  const initial: ScoreFormValues = {
    homeScore: saved ? String(saved.home) : "",
    awayScore: saved ? String(saved.away) : "",
    status: match.status === "live" ? "live" : "finished",
  };
  const [values, setValues] = useState(initial);
  const [goalRows, setGoalRows] = useState({
    home: toGoalRows(goals, match.homeTeam.id),
    away: toGoalRows(goals, match.awayTeam.id),
  });

  const rosterOf = (teamId: number) =>
    rosterAt(players, transfers, goals, teamId, match.matchDate);
  const homeRoster = rosterOf(match.homeTeam.id);
  const awayRoster = rosterOf(match.awayTeam.id);

  /** Gol yang dikirim: sebanyak skor tim, hanya baris yang pencetaknya dipilih. */
  function goalsFor(next: ScoreFormValues): GoalInput[] {
    const side = (rows: GoalRow[], teamId: number, score: string) =>
      rows
        .slice(0, Math.min(Number.parseInt(score, 10) || 0, MAX_GOAL_ROWS))
        .filter((row) => row.scorerId)
        .map((row) => ({
          teamId,
          scorerId: Number(row.scorerId),
          assistId: row.assistId ? Number(row.assistId) : null,
          isOwnGoal: row.isOwnGoal,
        }));
    return [
      ...side(goalRows.home, match.homeTeam.id, next.homeScore),
      ...side(goalRows.away, match.awayTeam.id, next.awayScore),
    ];
  }

  const result = validateMatchResult({ matchId: match.id, ...values });
  const outcome = result.ok
    ? matchOutcome({ ...match, ...result.value })
    : null;
  const preview = previewStandings(
    teams,
    matches,
    result.ok ? { ...match, ...result.value } : null,
  );
  const isStandingsChanged = preview.some(
    (row) => row.pointsChange !== 0 || row.positionChange !== 0,
  );
  const savedOutcome = matchOutcome(match);
  const notStarted =
    match.status === "scheduled" &&
    Date.parse(match.matchDate) > Date.parse(now);

  const { errors, formProps, actionProps } = useAdminForm({
    initial,
    parse: (next) => {
      const parsed = validateMatchResult({ matchId: match.id, ...next });
      return parsed.ok ? { ok: true, data: parsed.value } : parsed;
    },
    confirm: (data) => {
      const nextOutcome = matchOutcome({ ...match, ...data });
      if (match.status === "finished" && nextOutcome !== savedOutcome)
        return `Ganti hasil "${savedOutcome}" menjadi "${nextOutcome}"?`;
      if (notStarted)
        return "Laga ini belum waktunya mulai. Tetap simpan skornya?";
      return null;
    },
    onSave: (next) => onSave(next, goalsFor(next)),
    onCancel,
  });
  const goalError = (errors as Record<string, string | undefined>).goals;
  const scoreOf = (text: string) => {
    const value = Number.parseInt(text, 10);
    return Number.isNaN(value) || value < 0 ? 0 : value;
  };

  /** Tambah atau kurangi satu gol; isian kosong atau bukan angka dihitung 0. */
  const step = (name: "homeScore" | "awayScore", delta: 1 | -1) => {
    const current = Number.parseInt(values[name], 10);
    const base = Number.isNaN(current) ? 0 : current;
    const next = Math.min(MAX_SCORE, Math.max(0, base + delta));
    setValues({ ...values, [name]: String(next) });
  };

  const scoreInput = (name: "homeScore" | "awayScore", autoFocus: boolean) => {
    const teamName = (name === "homeScore" ? match.homeTeam : match.awayTeam)
      .name;
    const current = Number.parseInt(values[name], 10);
    const stepClass =
      "grid min-h-12 place-items-center rounded-[4px] border-2 border-navy font-display text-3xl leading-none font-bold text-navy hover:bg-tint active:bg-navy active:text-white disabled:border-line disabled:text-muted disabled:hover:bg-transparent";
    return (
      <Field name={name} label={teamName} error={errors[name]}>
        {({ className, ...props }) => (
          <>
            <input
              {...props}
              autoFocus={autoFocus}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={String(MAX_SCORE).length}
              value={values[name]}
              onChange={(event) =>
                setValues({ ...values, [name]: event.target.value })
              }
              onFocus={(event) => event.target.select()}
              className={`${className} text-center font-display text-4xl! font-bold tabular-nums`}
            />
            {/* Tombol besar untuk jempol, dipakai saat mencatat gol di pinggir lapangan. */}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-label={`Kurangi satu gol ${teamName}`}
                disabled={!(current > 0)}
                onClick={() => step(name, -1)}
                className={stepClass}
              >
                <span aria-hidden="true">−</span>
              </button>
              <button
                type="button"
                aria-label={`Tambah satu gol ${teamName}`}
                disabled={current >= MAX_SCORE}
                onClick={() => step(name, 1)}
                className={stepClass}
              >
                <span aria-hidden="true">+</span>
              </button>
            </div>
          </>
        )}
      </Field>
    );
  };

  return (
    <form
      {...formProps}
      aria-labelledby="judul-form"
      className="border-y-2 border-navy py-6"
    >
      <h2 id="judul-form" className="title-section">
        {match.status === "finished" ? "Koreksi skor" : "Isi skor"}
      </h2>
      <p className="mt-2 text-muted">
        {formatLongDay(match.matchDate)}, {formatTime(match.matchDate)} WIB
      </p>
      {savedOutcome ? <p>Skor sekarang: {savedOutcome}.</p> : null}
      {notStarted ? (
        <p className="mt-3 bg-tint px-4 py-3 font-semibold text-navy">
          Laga ini belum waktunya mulai. Pastikan Anda memilih laga yang benar.
        </p>
      ) : null}

      <div className="mt-5 grid gap-x-10 gap-y-8 md:grid-cols-2">
        <div>
          <div className="grid max-w-md grid-cols-2 gap-4">
            {scoreInput("homeScore", true)}
            {scoreInput("awayScore", false)}
            <div className="col-span-2">
              <Field
                name="status"
                label="Keadaan laga"
                hint="Klasemen hanya menghitung laga yang selesai."
                error={errors.status}
              >
                {(props) => (
                  <select
                    {...props}
                    value={values.status}
                    onChange={(event) =>
                      setValues({ ...values, status: event.target.value })
                    }
                  >
                    <option value="finished">Selesai</option>
                    <option value="live">Masih berlangsung</option>
                  </select>
                )}
              </Field>
            </div>
          </div>
          <div className="mt-8 space-y-6 border-t border-line pt-6">
            <GoalPicker
              team={match.homeTeam}
              score={scoreOf(values.homeScore)}
              players={homeRoster}
              opponent={match.awayTeam}
              opponentPlayers={awayRoster}
              rows={goalRows.home}
              onChange={(rows) => setGoalRows({ ...goalRows, home: rows })}
            />
            <GoalPicker
              team={match.awayTeam}
              score={scoreOf(values.awayScore)}
              players={awayRoster}
              opponent={match.homeTeam}
              opponentPlayers={homeRoster}
              rows={goalRows.away}
              onChange={(rows) => setGoalRows({ ...goalRows, away: rows })}
            />
            <p className="text-sm text-muted">
              Pencetak gol boleh dikosongkan. Untuk gol bunuh diri, pilih pemain
              lawan di bagian bawah daftar; golnya tidak masuk top skor.
              Statistik pemain di halaman
              Klasemen hanya menghitung laga yang selesai.
            </p>
            {goalError ? (
              <p role="alert" className="font-semibold text-navy">
                Perlu diperbaiki: {goalError}
              </p>
            ) : null}
          </div>
          <p
            aria-live="polite"
            className="mt-5 min-h-7 font-display text-xl font-semibold text-navy"
          >
            {outcome}
          </p>
          <SaveActions
            {...actionProps}
            label="Simpan skor"
            confirmLabel="Ya, simpan skor"
          />
        </div>
        <StandingsPreview
          rows={preview}
          title={result.ok ? "Klasemen setelah disimpan" : "Klasemen sekarang"}
          note={
            !result.ok
              ? "Isi kedua skor untuk melihat perubahannya."
              : isStandingsChanged
                ? "Latar biru muda: peringkat atau poin berubah."
                : "Peringkat dan poin tidak berubah."
          }
        />
      </div>
    </form>
  );
}
