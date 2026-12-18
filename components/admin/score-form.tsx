"use client";

import { useState } from "react";

import { Field } from "@/components/admin/field";
import { SaveActions } from "@/components/admin/save-actions";
import { StandingsPreview } from "@/components/admin/standings-preview";
import { useAdminForm } from "@/components/admin/use-admin-form";
import type { SaveResult } from "@/lib/admin-api";
import { formatLongDay, formatTime } from "@/lib/format";
import { MAX_SCORE, validateMatchResult } from "@/lib/match-result";
import { matchOutcome, visibleScore } from "@/lib/match-status";
import { previewStandings } from "@/lib/standings-preview";
import type { Match, Team } from "@/lib/types";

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
  onSave,
  onCancel,
}: {
  match: Match;
  teams: Team[];
  /** Semua laga musim ini, untuk menghitung klasemen. */
  matches: Match[];
  /** Waktu server saat halaman dibuka, ISO 8601. */
  now: string;
  onSave: (values: ScoreFormValues) => Promise<SaveResult>;
  onCancel: () => void;
}) {
  const saved = visibleScore(match);
  const initial: ScoreFormValues = {
    homeScore: saved ? String(saved.home) : "",
    awayScore: saved ? String(saved.away) : "",
    status: match.status === "live" ? "live" : "finished",
  };
  const [values, setValues] = useState(initial);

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
    onSave,
    onCancel,
  });

  const scoreInput = (name: "homeScore" | "awayScore", autoFocus: boolean) => (
    <Field
      name={name}
      label={(name === "homeScore" ? match.homeTeam : match.awayTeam).name}
      error={errors[name]}
    >
      {({ className, ...props }) => (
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
      )}
    </Field>
  );

  return (
    <form
      {...formProps}
      aria-labelledby="judul-form"
      className="border-y-2 border-navy py-6"
    >
      <h2
        id="judul-form"
        className="font-display text-3xl leading-none font-bold text-navy"
      >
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
