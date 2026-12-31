"use client";

import { useId } from "react";

import type { MatchGoal, SquadPlayer, Team } from "@/lib/types";

/** Pilihan satu baris gol; teks kosong berarti belum dipilih. */
export type GoalRow = {
  scorerId: string;
  assistId: string;
  /** Pencetaknya pemain lawan. */
  isOwnGoal: boolean;
};

const EMPTY_ROW: GoalRow = { scorerId: "", assistId: "", isOwnGoal: false };

/** Awalan nilai pilihan gol bunuh diri, untuk membedakannya dari gol biasa. */
const OWN_GOAL = "bunuh-diri-";

/** Baris gol awal dari gol yang sudah tercatat untuk tim ini. */
export const toGoalRows = (goals: MatchGoal[], teamId: number): GoalRow[] =>
  goals
    .filter((goal) => goal.teamId === teamId)
    .map((goal) => ({
      scorerId: String(goal.scorer.id),
      assistId: goal.assist ? String(goal.assist.id) : "",
      isOwnGoal: goal.isOwnGoal,
    }));

/** Baris gol paling banyak yang ditampilkan, supaya salah ketik skor tidak membuat ratusan baris. */
export const MAX_GOAL_ROWS = 30;

const playerLabel = (player: SquadPlayer) =>
  player.jerseyNumber == null
    ? player.name
    : `${player.jerseyNumber}. ${player.name}`;

const selectClass =
  "min-h-11 w-full min-w-0 rounded-[4px] border-2 border-muted bg-white px-2 py-2 text-base text-ink hover:border-navy";

/**
 * Pencetak gol dan assist satu tim, satu baris per gol sesuai skornya. Pemain
 * nonaktif hanya muncul bila sudah tercatat di laga ini. Gol bunuh diri dipilih
 * dari pemain lawan di daftar yang sama.
 */
export function GoalPicker({
  team,
  score,
  players,
  opponent,
  opponentPlayers,
  rows,
  onChange,
}: {
  team: Team;
  score: number;
  /** Semua pemain tim ini. */
  players: SquadPlayer[];
  opponent: Team;
  /** Semua pemain lawan, untuk gol bunuh diri. */
  opponentPlayers: SquadPlayer[];
  rows: GoalRow[];
  onChange: (rows: GoalRow[]) => void;
}) {
  const id = useId();
  const count = Math.min(score, MAX_GOAL_ROWS);
  const chosen = new Set(rows.flatMap((row) => [row.scorerId, row.assistId]));
  const isSelectable = (player: SquadPlayer) =>
    player.isActive || chosen.has(String(player.id));
  const options = players.filter(isSelectable);
  const ownGoalOptions = opponentPlayers.filter(isSelectable);

  function update(index: number, patch: Partial<GoalRow>) {
    const next = Array.from(
      { length: Math.max(rows.length, index + 1) },
      (_, i) => rows[i] ?? EMPTY_ROW,
    );
    next[index] = { ...next[index], ...patch };
    // Assist tidak boleh pemain yang sama dengan pencetaknya, dan gol bunuh
    // diri tidak punya assist.
    if (
      next[index].isOwnGoal ||
      next[index].assistId === next[index].scorerId
    )
      next[index].assistId = "";
    onChange(next);
  }

  return (
    <fieldset className="min-w-0">
      <legend className="font-display text-xl font-bold text-navy uppercase italic">
        Gol {team.shortName}
      </legend>
      {count === 0 ? (
        <p className="mt-1 text-sm text-muted">Belum ada gol.</p>
      ) : options.length === 0 && ownGoalOptions.length === 0 ? (
        <p className="mt-1 text-sm text-muted">
          Belum ada pemain {team.name}. Tambahkan lewat menu Tim, tombol Pemain,
          supaya pencetak gol bisa dicatat.
        </p>
      ) : (
        <ol className="mt-2 space-y-3">
          {Array.from({ length: count }, (_, index) => {
            const row = rows[index] ?? EMPTY_ROW;
            const scorerId = `${id}-gol-${index}`;
            const assistId = `${id}-assist-${index}`;
            return (
              <li
                key={index}
                className="grid grid-cols-[2rem_minmax(0,1fr)] items-start gap-x-2 gap-y-1 sm:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)]"
              >
                <span className="pt-2.5 font-display text-xl font-bold text-navy tabular-nums">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <label htmlFor={scorerId} className="sr-only">
                    Pencetak gol {index + 1} {team.name}
                  </label>
                  <select
                    id={scorerId}
                    value={
                      row.isOwnGoal ? `${OWN_GOAL}${row.scorerId}` : row.scorerId
                    }
                    onChange={(event) => {
                      const { value } = event.target;
                      const isOwnGoal = value.startsWith(OWN_GOAL);
                      update(index, {
                        scorerId: isOwnGoal
                          ? value.slice(OWN_GOAL.length)
                          : value,
                        isOwnGoal,
                      });
                    }}
                    className={selectClass}
                  >
                    <option value="">Pencetak gol</option>
                    {options.map((player) => (
                      <option key={player.id} value={player.id}>
                        {playerLabel(player)}
                      </option>
                    ))}
                    {ownGoalOptions.length > 0 ? (
                      <optgroup label={`Gol bunuh diri ${opponent.shortName}`}>
                        {ownGoalOptions.map((player) => (
                          <option
                            key={player.id}
                            value={`${OWN_GOAL}${player.id}`}
                          >
                            Bunuh diri: {playerLabel(player)}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                  </select>
                </div>
                <div className="col-start-2 min-w-0 sm:col-start-3">
                  <label htmlFor={assistId} className="sr-only">
                    Assist gol {index + 1} {team.name}
                  </label>
                  <select
                    id={assistId}
                    value={row.assistId}
                    disabled={!row.scorerId || row.isOwnGoal}
                    onChange={(event) =>
                      update(index, { assistId: event.target.value })
                    }
                    className={`${selectClass} disabled:border-line disabled:text-muted`}
                  >
                    <option value="">Tanpa assist</option>
                    {options
                      .filter((player) => String(player.id) !== row.scorerId)
                      .map((player) => (
                        <option key={player.id} value={player.id}>
                          Assist: {playerLabel(player)}
                        </option>
                      ))}
                  </select>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </fieldset>
  );
}
