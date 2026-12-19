"use client";

import { useId, useState } from "react";

import { SaveError } from "@/components/admin/save-error";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { useSave } from "@/components/admin/use-save";
import { TeamLabel } from "@/components/team-label";
import type { SaveResult } from "@/lib/admin-api";
import { ROLE_LABEL, type LineupRole, type SeriesInfo } from "@/lib/series";
import type { Signup } from "@/lib/db/queries/signups";
import type { LineupInput } from "@/lib/series-form";
import type { SquadPlayer, Team } from "@/lib/types";

type Pick = { role: LineupRole; isKeeper: boolean };

const selectClass =
  "min-h-11 rounded-[4px] border-2 border-muted bg-white px-2 text-base text-ink hover:border-navy";

export function LineupEditor({
  series,
  teams,
  players,
  signups,
  onSave,
  onCancel,
}: {
  series: SeriesInfo;
  /** Yang mendaftar ikut lewat Area pemain. */
  signups: Signup[];
  teams: Team[];
  players: SquadPlayer[];
  onSave: (input: LineupInput) => Promise<SaveResult>;
  onCancel: () => void;
}) {
  const baseId = useId();
  const [picks, setPicks] = useState<Map<number, Pick>>(
    () =>
      new Map(
        series.lineup
          .filter((entry) => entry.playerId !== null)
          .map((entry) => [
            entry.playerId!,
            { role: entry.role, isKeeper: entry.isKeeper },
          ]),
      ),
  );
  const [reserves, setReserves] = useState(
    series.lineup
      .filter((entry) => entry.playerId === null)
      .map((entry) => entry.name)
      .join("\n"),
  );
  const { isSaving, failure, run } = useSave();
  // Pemain di susunan yang tidak punya tim liga, jadi tidak tampil di kolom tim.
  const squadIds = new Set(players.map((player) => player.id));
  const generalPicks = series.lineup.filter(
    (entry) =>
      entry.playerId !== null &&
      !squadIds.has(entry.playerId) &&
      picks.has(entry.playerId),
  );

  function update(playerId: number, next: Pick | null) {
    setPicks((current) => {
      const copy = new Map(current);
      if (next) copy.set(playerId, next);
      else copy.delete(playerId);
      return copy;
    });
  }

  function submit() {
    run(() =>
      onSave({
        players: [...picks].map(([playerId, pick]) => ({ playerId, ...pick })),
        reserves: reserves.split("\n"),
      }),
    );
  }

  return (
    <form
      noValidate
      aria-labelledby={`${baseId}-judul`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!isSaving) submit();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !isSaving) onCancel();
      }}
      className="border-y-2 border-navy py-6"
    >
      <h2 id={`${baseId}-judul`} className="title-section">
        Susunan {series.title}
      </h2>
      <p className="mt-1 max-w-prose text-muted">
        Pilih siapa yang main di tiap tim. Tim pemain mengikuti data tim saat
        ini; pindahkan pemain lewat halaman Transfer bila perlu.
      </p>

      <section aria-label="Yang mendaftar ikut" className="mt-6 bg-tint p-4">
        <h3 className="font-semibold">
          Yang mendaftar ikut lewat situs ({signups.length})
        </h3>
        {signups.length > 0 ? (
          <ol className="mt-1 list-decimal columns-1 pl-6 sm:columns-2">
            {signups.map((signup) => (
              <li key={signup.userId}>
                {signup.name}
                {signup.teamName ? (
                  <span className="text-muted">, {signup.teamName}</span>
                ) : (
                  <span className="text-muted">
                    , belum tersambung ke pemain
                  </span>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-muted">Belum ada pendaftar.</p>
        )}
      </section>

      <div className="mt-6 grid gap-x-8 gap-y-8 lg:grid-cols-2">
        {teams.map((team) => {
          const squad = players.filter(
            (player) =>
              player.teamId === team.id &&
              (player.isActive || picks.has(player.id)),
          );
          const chosen = squad.filter((player) => picks.has(player.id)).length;
          return (
            <fieldset key={team.id} className="min-w-0">
              <legend className="w-full border-b-2 border-navy pb-1 font-semibold">
                <span className="flex items-center justify-between gap-3">
                  <TeamLabel team={team} />
                  <span className="text-sm text-muted">{chosen} main</span>
                </span>
              </legend>
              {squad.length === 0 ? (
                <p className="py-2 text-muted">Belum ada pemain aktif.</p>
              ) : (
                <ul>
                  {squad.map((player) => {
                    const pick = picks.get(player.id) ?? null;
                    const id = `${baseId}-${player.id}`;
                    return (
                      <li
                        key={player.id}
                        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line py-2"
                      >
                        <label htmlFor={id} className="min-w-0 break-words">
                          {player.name}
                        </label>
                        <span className="flex items-center gap-3">
                          <select
                            id={id}
                            value={pick?.role ?? ""}
                            onChange={(event) => {
                              const role = event.target.value as
                                LineupRole | "";
                              update(
                                player.id,
                                role
                                  ? { role, isKeeper: pick?.isKeeper ?? false }
                                  : null,
                              );
                            }}
                            className={selectClass}
                          >
                            <option value="">Tidak main</option>
                            {Object.entries(ROLE_LABEL).map(
                              ([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ),
                            )}
                          </select>
                          <label className="flex min-h-11 items-center gap-2">
                            <input
                              type="checkbox"
                              checked={pick?.isKeeper ?? false}
                              disabled={!pick}
                              onChange={(event) =>
                                pick &&
                                update(player.id, {
                                  ...pick,
                                  isKeeper: event.target.checked,
                                })
                              }
                              className="size-5"
                            />
                            Kiper
                          </label>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </fieldset>
          );
        })}
      </div>

      {generalPicks.length > 0 ? (
        <fieldset className="mt-8 max-w-xl">
          <legend className="font-semibold">
            Pemain umum sebagai cadangan ({generalPicks.length})
          </legend>
          <p className="text-sm text-muted">
            Disetujui dari Daftar tunggu dan belum punya tim liga.
          </p>
          <ul className="mt-2">
            {generalPicks.map((entry) => (
              <li
                key={entry.playerId}
                className="flex items-center justify-between gap-3 border-b border-line py-2"
              >
                <span className="break-words">{entry.name}</span>
                <button
                  type="button"
                  onClick={() => update(entry.playerId!, null)}
                  aria-label={`Keluarkan ${entry.name} dari susunan`}
                  className={secondaryButton}
                >
                  Keluarkan
                </button>
              </li>
            ))}
          </ul>
        </fieldset>
      ) : null}

      <div className="mt-8 max-w-xl">
        <label
          htmlFor={`${baseId}-cadangan`}
          className="mb-1 block font-semibold"
        >
          Cadangan seluruh tim (boleh kosong)
        </label>
        <textarea
          id={`${baseId}-cadangan`}
          rows={3}
          value={reserves}
          onChange={(event) => setReserves(event.target.value)}
          aria-describedby={`${baseId}-cadangan-catatan`}
          className="min-h-11 w-full rounded-[4px] border-2 border-muted bg-white px-3 py-2 text-base text-ink hover:border-navy"
        />
        <p
          id={`${baseId}-cadangan-catatan`}
          className="mt-1 text-sm text-muted"
        >
          Satu nama per baris. Boleh nama yang belum terdaftar sebagai pemain.
        </p>
      </div>

      <SaveError failure={failure} />
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" disabled={isSaving} className={primaryButton}>
          {isSaving ? "Menyimpan..." : "Simpan susunan"}
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          className={secondaryButton}
        >
          Batal
        </button>
      </div>
    </form>
  );
}
