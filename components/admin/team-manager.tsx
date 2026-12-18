"use client";

import { useRef, useState } from "react";

import { ManagerHeader } from "@/components/admin/manager-header";
import { PlayerManager } from "@/components/admin/player-manager";
import { secondaryButton } from "@/components/admin/styles";
import { TeamForm } from "@/components/admin/team-form";
import { useServerData } from "@/components/admin/use-save";
import { TeamLabel } from "@/components/team-label";
import { sendAdmin, type SaveResult } from "@/lib/admin-api";
import type { TeamFormValues } from "@/lib/team-form";
import type { SquadPlayer, Team } from "@/lib/types";

export function TeamManager({
  initialTeams,
  initialPlayers,
}: {
  initialTeams: Team[];
  initialPlayers: SquadPlayer[];
}) {
  const {
    data: teams,
    setData: setTeams,
    refresh,
  } = useServerData(initialTeams);
  const { data: players, setData: setPlayers } = useServerData(initialPlayers);
  /** Tim yang daftar pemainnya sedang dibuka. */
  const [squadOf, setSquadOf] = useState<number | null>(null);
  /** "new" untuk form kosong, angka untuk id yang sedang diubah. */
  const [editing, setEditing] = useState<"new" | number | null>(null);
  const [message, setMessage] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  const sorted = [...teams].sort((a, b) => a.name.localeCompare(b.name, "id"));

  function open(target: "new" | number) {
    setMessage("");
    setEditing(target);
  }

  function finish(text: string) {
    setEditing(null);
    setMessage(text);
    headingRef.current?.focus();
  }

  async function save(values: TeamFormValues): Promise<SaveResult> {
    const isNew = editing === "new";
    const result = await sendAdmin<{ team: Team }>(
      isNew ? "POST" : "PUT",
      isNew ? "tim" : `tim/${editing}`,
      values,
    );
    if (!result.ok) return result.failure;
    const { team } = result.data;
    setTeams((current) => [
      ...current.filter(({ id }) => id !== team.id),
      team,
    ]);
    refresh();
    finish(`${team.name} ${isNew ? "ditambahkan" : "diperbarui"}.`);
    return null;
  }

  const squadTeam = teams.find(({ id }) => id === squadOf);
  if (squadTeam) {
    return (
      <PlayerManager
        team={squadTeam}
        players={players.filter(({ teamId }) => teamId === squadTeam.id)}
        onSaved={(player) => {
          setPlayers((current) => [
            ...current.filter(({ id }) => id !== player.id),
            player,
          ]);
          refresh();
        }}
        onBack={() => {
          setSquadOf(null);
          setMessage("");
        }}
      />
    );
  }

  return (
    <>
      <ManagerHeader
        ref={headingRef}
        title="Kelola tim"
        addLabel="Tambah tim"
        onAdd={editing === null ? () => open("new") : null}
        message={message}
      />

      {editing !== null ? (
        <TeamForm
          key={editing}
          team={teams.find(({ id }) => id === editing) ?? null}
          others={teams.filter(({ id }) => id !== editing)}
          onSave={save}
          onCancel={() => finish("")}
        />
      ) : sorted.length > 0 ? (
        <ul className="border-t-2 border-navy">
          {sorted.map((team) => (
            <li
              key={team.id}
              className="flex items-center justify-between gap-4 border-b border-line py-3"
            >
              <div className="min-w-0">
                <p className="font-display text-xl leading-tight font-semibold">
                  <TeamLabel team={team} />
                </p>
                <p className="text-sm break-words text-muted">
                  Nama singkat: {team.shortName}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSquadOf(team.id)}
                  aria-label={`Pemain ${team.name}`}
                  className={secondaryButton}
                >
                  Pemain (
                  {
                    players.filter(
                      ({ teamId, isActive }) => teamId === team.id && isActive,
                    ).length
                  }
                  )
                </button>
                <button
                  type="button"
                  onClick={() => open(team.id)}
                  aria-label={`Ubah ${team.name}`}
                  className={secondaryButton}
                >
                  Ubah
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="border-y border-line py-6">
          <p className="font-semibold">Belum ada tim.</p>
          <p className="mt-1 text-muted">
            Tambahkan minimal dua tim supaya pertandingan bisa dijadwalkan.
          </p>
        </div>
      )}
    </>
  );
}
