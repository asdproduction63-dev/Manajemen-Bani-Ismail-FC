"use client";

import { useRef, useState } from "react";

import { PlayerForm } from "@/components/admin/player-form";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { TeamLabel } from "@/components/team-label";
import { sendAdmin, type SaveResult } from "@/lib/admin-api";
import type { PlayerFormValues } from "@/lib/player-form";
import type { SquadPlayer, Team } from "@/lib/types";

/** Daftar pemain satu tim, dengan form tambah dan ubah. */
export function PlayerManager({
  team,
  players,
  onSaved,
  onBack,
}: {
  team: Team;
  /** Pemain tim ini saja. */
  players: SquadPlayer[];
  onSaved: (player: SquadPlayer) => void;
  onBack: () => void;
}) {
  const [editing, setEditing] = useState<"new" | number | null>(null);
  const [message, setMessage] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  function finish(text: string) {
    setEditing(null);
    setMessage(text);
    headingRef.current?.focus();
  }

  async function save(values: PlayerFormValues): Promise<SaveResult> {
    const isNew = editing === "new";
    const result = await sendAdmin<{ player: SquadPlayer }>(
      isNew ? "POST" : "PUT",
      isNew ? `pemain?tim=${team.id}` : `pemain/${editing}`,
      values,
    );
    if (!result.ok) return result.failure;
    onSaved(result.data.player);
    finish(
      `${result.data.player.name} ${isNew ? "ditambahkan" : "diperbarui"}.`,
    );
    return null;
  }

  return (
    <section aria-labelledby="judul-pemain">
      <button
        type="button"
        onClick={onBack}
        className="-ml-1 inline-flex min-h-11 items-center px-1 font-semibold text-navy underline underline-offset-4 hover:decoration-2"
      >
        Kembali ke daftar tim
      </button>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h2
          id="judul-pemain"
          ref={headingRef}
          tabIndex={-1}
          className="title-section outline-none"
        >
          <TeamLabel team={team} />
        </h2>
        {editing === null ? (
          <button
            type="button"
            onClick={() => {
              setMessage("");
              setEditing("new");
            }}
            className={primaryButton}
          >
            Tambah pemain
          </button>
        ) : null}
      </div>
      <p role="status" className="my-4 min-h-6 font-semibold text-navy">
        {message}
      </p>

      {editing !== null ? (
        <PlayerForm
          key={editing}
          team={team}
          player={players.find(({ id }) => id === editing) ?? null}
          teammates={players.filter(({ id }) => id !== editing)}
          onSave={save}
          onCancel={() => finish("")}
        />
      ) : players.length > 0 ? (
        <ul className="border-t-2 border-navy">
          {players.map((player) => (
            <li
              key={player.id}
              className="flex items-center justify-between gap-4 border-b border-line py-3"
            >
              <p
                className={`flex min-w-0 items-baseline gap-3 font-display text-xl leading-tight font-semibold ${player.isActive ? "" : "text-muted"}`}
              >
                <span className="w-8 shrink-0 text-right tabular-nums">
                  {player.jerseyNumber ?? ""}
                </span>
                <span className="min-w-0 break-words">
                  {player.name}
                  {player.isActive ? null : (
                    <span className="ml-2 font-sans text-sm font-normal">
                      (nonaktif)
                    </span>
                  )}
                </span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setMessage("");
                  setEditing(player.id);
                }}
                aria-label={`Ubah ${player.name}`}
                className={`${secondaryButton} shrink-0`}
              >
                Ubah
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="border-y border-line py-6">
          <p className="font-semibold">Belum ada pemain di tim ini.</p>
          <p className="mt-1 text-muted">
            Tambahkan pemain supaya pencetak gol bisa dicatat saat mengisi skor.
          </p>
        </div>
      )}
    </section>
  );
}
