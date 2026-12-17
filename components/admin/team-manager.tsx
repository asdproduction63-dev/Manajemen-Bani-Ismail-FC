"use client";

import { useRef, useState } from "react";

import { ManagerHeader } from "@/components/admin/manager-header";
import { secondaryButton } from "@/components/admin/styles";
import { TeamForm } from "@/components/admin/team-form";
import { TeamLabel } from "@/components/team-label";
import type { Team } from "@/lib/types";

export function TeamManager({ initialTeams }: { initialTeams: Team[] }) {
  // TODO: ganti state ini dengan Server Action pada task backend Panel Admin.
  const [teams, setTeams] = useState(initialTeams);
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

  function save(data: Omit<Team, "id">) {
    setTeams((current) =>
      editing === "new"
        ? [
            ...current,
            { ...data, id: Math.max(0, ...current.map(({ id }) => id)) + 1 },
          ]
        : current.map((team) =>
            team.id === editing ? { ...data, id: team.id } : team,
          ),
    );
    finish(`${data.name} ${editing === "new" ? "ditambahkan" : "diperbarui"}.`);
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
              <button
                type="button"
                onClick={() => open(team.id)}
                aria-label={`Ubah ${team.name}`}
                className={`${secondaryButton} shrink-0`}
              >
                Ubah
              </button>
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
