"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { ManagerHeader } from "@/components/admin/manager-header";
import { PlayerForm } from "@/components/admin/player-form";
import { SaveError } from "@/components/admin/save-error";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { useSave, useServerData } from "@/components/admin/use-save";
import { sendAdmin, type SaveResult } from "@/lib/admin-api";
import type { DirectoryPlayer } from "@/lib/db/queries/player-directory";
import type { PlayerFormValues } from "@/lib/player-form";
import type { GeneralPlayer } from "@/lib/db/mutations/players";
import type { Team } from "@/lib/types";

const controlClass =
  "min-h-11 w-full rounded-[4px] border-2 border-muted bg-white px-3 py-2 text-base text-ink hover:border-navy";

type Status = "semua" | "aktif" | "nonaktif";

function AssignTeam({
  player,
  teams,
  onDone,
  onCancel,
}: {
  player: DirectoryPlayer;
  teams: Team[];
  onDone: (teamId: number) => void;
  onCancel: () => void;
}) {
  const baseId = useId();
  const [teamId, setTeamId] = useState("");
  const { isSaving, failure, run } = useSave();
  return (
    <form
      className="mt-3 flex flex-col gap-3 bg-tint p-4 sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        run(async () => {
          const result = await sendAdmin("PUT", `pemain/${player.id}/tim`, {
            teamId,
          });
          if (!result.ok) return result.failure;
          onDone(Number(teamId));
          return null;
        });
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !isSaving) onCancel();
      }}
    >
      <div className="sm:w-64">
        <label htmlFor={`${baseId}-tim`} className="mb-1 block font-semibold">
          Tim liga untuk {player.name}
        </label>
        <select
          id={`${baseId}-tim`}
          autoFocus
          value={teamId}
          onChange={(event) => setTeamId(event.target.value)}
          className={controlClass}
        >
          <option value="">Pilih tim</option>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={isSaving || !teamId}
          className={`${primaryButton} disabled:cursor-not-allowed`}
        >
          {isSaving ? "Menyimpan..." : "Masukkan"}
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
      <SaveError failure={failure} />
    </form>
  );
}

function Row({
  player,
  team,
  teams,
  isConfirming,
  onAskDelete,
  onCancelDelete,
  onDelete,
  onAssigned,
}: {
  player: DirectoryPlayer;
  team: Team | undefined;
  teams: Team[];
  isConfirming: boolean;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => Promise<SaveResult>;
  onAssigned: (teamId: number) => void;
}) {
  const { isSaving, failure, run } = useSave();
  const [assigning, setAssigning] = useState(false);
  const facts = [
    player.isActive ? "Aktif" : "Nonaktif",
    player.position,
    player.goals || player.assists
      ? `${player.goals} gol, ${player.assists} assist`
      : null,
    player.hasAccount ? "Punya akun" : null,
    team ? `Tim liga: ${team.name}` : null,
  ].filter(Boolean);
  return (
    <li className="border-b border-line py-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <p className="font-semibold break-words">{player.name}</p>
          <p className="text-sm text-muted">{facts.join(", ")}</p>
        </div>
        {isConfirming ? (
          <div
            role="group"
            aria-label={`Hapus ${player.name}?`}
            onKeyDown={(event) => {
              if (event.key === "Escape" && !isSaving) onCancelDelete();
            }}
            className="flex flex-wrap items-center gap-3 sm:max-w-md"
          >
            <span className="w-full font-semibold sm:w-auto">
              Hapus {player.name} selamanya?
            </span>
            <button
              type="button"
              autoFocus
              disabled={isSaving}
              onClick={onCancelDelete}
              className={secondaryButton}
            >
              Tidak
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => run(onDelete)}
              className={primaryButton}
            >
              {isSaving ? "Menghapus..." : "Ya, hapus"}
            </button>
            <SaveError failure={failure} />
          </div>
        ) : (
          <div className="flex shrink-0 flex-wrap gap-2 self-start sm:self-auto">
            {team || teams.length === 0 ? null : (
              <button
                type="button"
                aria-expanded={assigning}
                onClick={() => setAssigning((open) => !open)}
                aria-label={`Masukkan ${player.name} ke tim liga`}
                className={secondaryButton}
              >
                Masukkan ke tim liga
              </button>
            )}
            <button
              type="button"
              id={`hapus-pemain-${player.id}`}
              onClick={onAskDelete}
              aria-label={`Hapus ${player.name}`}
              className={secondaryButton}
            >
              Hapus
            </button>
          </div>
        )}
      </div>
      {assigning && !team ? (
        <AssignTeam
          player={player}
          teams={teams}
          onCancel={() => setAssigning(false)}
          onDone={(teamId) => {
            setAssigning(false);
            onAssigned(teamId);
          }}
        />
      ) : null}
    </li>
  );
}

export function PlayerDirectory({
  teams,
  initialPlayers,
}: {
  /** Tim liga, hanya untuk keterangan dan memasukkan pemain umum ke tim. */
  teams: Team[];
  initialPlayers: DirectoryPlayer[];
}) {
  const baseId = useId();
  const {
    data: players,
    setData: setPlayers,
    refresh,
  } = useServerData(initialPlayers);
  const [adding, setAdding] = useState(false);
  const [status, setStatus] = useState<Status>("semua");
  const [search, setSearch] = useState("");
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  const teamById = new Map(teams.map((team) => [team.id, team]));
  const term = search.trim().toLowerCase();
  const shown = players.filter(
    (player) =>
      (status === "semua" || player.isActive === (status === "aktif")) &&
      (!term || player.name.toLowerCase().includes(term)),
  );
  const active = players.filter((player) => player.isActive).length;

  function finish(text: string) {
    setAdding(false);
    setConfirmingId(null);
    setMessage(text);
    headingRef.current?.focus();
  }

  async function add(values: PlayerFormValues): Promise<SaveResult> {
    const result = await sendAdmin<{ player: GeneralPlayer }>(
      "POST",
      "pemain",
      values,
    );
    if (!result.ok) return result.failure;
    const { player } = result.data;
    setPlayers((current) =>
      [
        ...current,
        {
          id: player.id,
          teamId: null,
          name: player.name,
          position: null,
          isActive: player.isActive,
          goals: 0,
          assists: 0,
          hasAccount: false,
        },
      ].sort((a, b) => a.name.localeCompare(b.name, "id")),
    );
    refresh();
    finish(`${player.name} ditambahkan ke daftar pemain.`);
    return null;
  }

  async function remove(player: DirectoryPlayer): Promise<SaveResult> {
    const result = await sendAdmin("DELETE", `pemain/${player.id}`);
    if (!result.ok) return result.failure;
    setPlayers((current) => current.filter(({ id }) => id !== player.id));
    refresh();
    finish(`${player.name} dihapus.`);
    return null;
  }

  return (
    <>
      <ManagerHeader
        ref={headingRef}
        title="Semua pemain"
        addLabel="Tambah pemain"
        onAdd={
          adding
            ? null
            : () => {
                setMessage("");
                setConfirmingId(null);
                setAdding(true);
              }
        }
        message={message}
      >
        <p className="mt-2 max-w-prose text-lg text-muted">
          Daftar umum untuk futsal dan mini soccer: {players.length} pemain,{" "}
          {active} aktif. Pemain baru tidak perlu punya tim; masukkan ke tim
          liga hanya kalau ia ikut liga.
        </p>
      </ManagerHeader>

      {adding ? (
        <div className="mb-8">
          <PlayerForm
            team={null}
            player={null}
            teammates={players.map((player) => ({
              id: player.id,
              teamId: player.teamId ?? 0,
              name: player.name,
              jerseyNumber: null,
              isActive: player.isActive,
            }))}
            onSave={add}
            onCancel={() => finish("")}
          />
        </div>
      ) : null}

      <div className="grid gap-4 border-y border-line py-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${baseId}-cari`}
            className="mb-1 block font-semibold"
          >
            Cari nama
          </label>
          <input
            id={`${baseId}-cari`}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className={controlClass}
          />
        </div>
        <div>
          <label
            htmlFor={`${baseId}-status`}
            className="mb-1 block font-semibold"
          >
            Status
          </label>
          <select
            id={`${baseId}-status`}
            value={status}
            onChange={(event) => setStatus(event.target.value as Status)}
            className={controlClass}
          >
            <option value="semua">Semua pemain</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
        </div>
      </div>
      <p role="status" className="mt-3 text-sm text-muted">
        {shown.length} pemain tampil
      </p>

      {shown.length > 0 ? (
        <ul>
          {shown.map((player) => (
            <Row
              key={player.id}
              player={player}
              team={
                player.teamId === null ? undefined : teamById.get(player.teamId)
              }
              teams={teams}
              isConfirming={confirmingId === player.id}
              onAskDelete={() => {
                setMessage("");
                setConfirmingId(player.id);
              }}
              onCancelDelete={() => {
                flushSync(() => setConfirmingId(null));
                document.getElementById(`hapus-pemain-${player.id}`)?.focus();
              }}
              onDelete={() => remove(player)}
              onAssigned={(teamId) => {
                setPlayers((current) =>
                  current.map((item) =>
                    item.id === player.id ? { ...item, teamId } : item,
                  ),
                );
                refresh();
                setMessage(
                  `${player.name} masuk ${teamById.get(teamId)?.name ?? "tim liga"}.`,
                );
                headingRef.current?.focus();
              }}
            />
          ))}
        </ul>
      ) : (
        <div className="border-b border-line py-6">
          <p className="font-semibold">
            {players.length === 0
              ? "Belum ada pemain."
              : "Tidak ada pemain yang cocok."}
          </p>
          <p className="mt-1 text-muted">
            {players.length === 0
              ? "Tekan Tambah pemain untuk mengisi daftar."
              : "Ubah pencarian atau pilih Semua pemain."}
          </p>
        </div>
      )}
    </>
  );
}
