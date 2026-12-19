"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { ManagerHeader } from "@/components/admin/manager-header";
import { PlayerForm } from "@/components/admin/player-form";
import { SaveError } from "@/components/admin/save-error";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { useSave, useServerData } from "@/components/admin/use-save";
import { TeamLabel } from "@/components/team-label";
import { sendAdmin, type SaveResult } from "@/lib/admin-api";
import type { DirectoryPlayer } from "@/lib/db/queries/player-directory";
import type { PlayerFormValues } from "@/lib/player-form";
import type { SquadPlayer, Team } from "@/lib/types";

const controlClass =
  "min-h-11 w-full rounded-[4px] border-2 border-muted bg-white px-3 py-2 text-base text-ink hover:border-navy";

function Row({
  player,
  team,
  isConfirming,
  onAskDelete,
  onCancelDelete,
  onDelete,
}: {
  player: DirectoryPlayer;
  team: Team | undefined;
  isConfirming: boolean;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => Promise<SaveResult>;
}) {
  const { isSaving, failure, run } = useSave();
  const facts = [
    player.isActive ? "Aktif" : "Nonaktif",
    player.position,
    player.goals || player.assists
      ? `${player.goals} gol, ${player.assists} assist`
      : null,
    player.hasAccount ? "Punya akun" : null,
  ].filter(Boolean);
  return (
    <li className="flex flex-col gap-3 border-b border-line py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <p className="font-semibold break-words">{player.name}</p>
        <div className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
          {team ? <TeamLabel team={team} /> : null}
          <span>{facts.join(", ")}</span>
        </div>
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
        <button
          type="button"
          id={`hapus-pemain-${player.id}`}
          onClick={onAskDelete}
          aria-label={`Hapus ${player.name}`}
          className={`${secondaryButton} shrink-0 self-start sm:self-auto`}
        >
          Hapus
        </button>
      )}
    </li>
  );
}

export function PlayerDirectory({
  teams,
  initialPlayers,
}: {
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
  const [addTeamId, setAddTeamId] = useState(teams[0]?.id ?? 0);
  const [teamFilter, setTeamFilter] = useState(0);
  const [search, setSearch] = useState("");
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  const teamById = new Map(teams.map((team) => [team.id, team]));
  const term = search.trim().toLowerCase();
  const shown = players.filter(
    (player) =>
      (!teamFilter || player.teamId === teamFilter) &&
      (!term || player.name.toLowerCase().includes(term)),
  );
  const addTeam = teamById.get(addTeamId);

  function finish(text: string) {
    setAdding(false);
    setConfirmingId(null);
    setMessage(text);
    headingRef.current?.focus();
  }

  async function add(values: PlayerFormValues): Promise<SaveResult> {
    const result = await sendAdmin<{ player: SquadPlayer }>(
      "POST",
      `pemain?tim=${addTeamId}`,
      values,
    );
    if (!result.ok) return result.failure;
    const { player } = result.data;
    setPlayers((current) =>
      [
        ...current,
        {
          id: player.id,
          teamId: player.teamId,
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
    finish(`${player.name} ditambahkan ke ${addTeam?.name ?? "tim"}.`);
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
          {players.length} pemain dari {teams.length} tim. Pemain dengan gol,
          assist, atau tagihan tidak bisa dihapus; nonaktifkan lewat menu Tim.
        </p>
      </ManagerHeader>

      {adding ? (
        <div className="mb-8">
          <label
            htmlFor={`${baseId}-tim-baru`}
            className="mb-1 block font-semibold"
          >
            Tim pemain baru
          </label>
          <select
            id={`${baseId}-tim-baru`}
            value={addTeamId}
            onChange={(event) => setAddTeamId(Number(event.target.value))}
            className={`${controlClass} mb-4 max-w-xs`}
          >
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
          {addTeam ? (
            <PlayerForm
              key={addTeam.id}
              team={addTeam}
              player={null}
              teammates={players
                .filter((player) => player.teamId === addTeam.id)
                .map((player) => ({
                  id: player.id,
                  teamId: player.teamId,
                  name: player.name,
                  jerseyNumber: null,
                  isActive: player.isActive,
                }))}
              onSave={add}
              onCancel={() => finish("")}
            />
          ) : null}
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
          <label htmlFor={`${baseId}-tim`} className="mb-1 block font-semibold">
            Tim
          </label>
          <select
            id={`${baseId}-tim`}
            value={teamFilter}
            onChange={(event) => setTeamFilter(Number(event.target.value))}
            className={controlClass}
          >
            <option value={0}>Semua tim</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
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
              team={teamById.get(player.teamId)}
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
            />
          ))}
        </ul>
      ) : (
        <div className="border-b border-line py-6">
          <p className="font-semibold">Tidak ada pemain yang cocok.</p>
          <p className="mt-1 text-muted">
            Ubah pencarian atau pilih Semua tim.
          </p>
        </div>
      )}
    </>
  );
}
