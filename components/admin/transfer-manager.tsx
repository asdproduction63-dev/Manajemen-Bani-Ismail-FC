"use client";

import { useState, type FormEvent } from "react";

import { Field } from "@/components/admin/field";
import { SaveError } from "@/components/admin/save-error";
import { primaryButton } from "@/components/admin/styles";
import { useSave, useServerData } from "@/components/admin/use-save";
import { TeamLabel } from "@/components/team-label";
import { TransferList, WindowNote } from "@/components/transfers";
import { sendAdmin } from "@/lib/admin-api";
import {
  MAX_SQUAD_LIMIT,
  type Transfer,
  type TransferWindow,
} from "@/lib/transfers";
import type { SquadPlayer, Team } from "@/lib/types";

export function TransferManager({
  seasonName,
  initialLimit,
  teams,
  initialPlayers,
  initialTransfers,
  window,
}: {
  seasonName: string;
  initialLimit: number | null;
  teams: Team[];
  initialPlayers: SquadPlayer[];
  initialTransfers: Transfer[];
  window: TransferWindow;
}) {
  const {
    data: players,
    setData: setPlayers,
    refresh,
  } = useServerData(initialPlayers);
  const { data: transfers, setData: setTransfers } =
    useServerData(initialTransfers);
  const { data: limit, setData: setLimit } = useServerData(initialLimit);
  const [limitInput, setLimitInput] = useState(
    initialLimit === null ? "" : String(initialLimit),
  );
  const [playerId, setPlayerId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [message, setMessage] = useState("");
  const limitSave = useSave();
  const transferSave = useSave();

  const sortedTeams = [...teams].sort((a, b) =>
    a.name.localeCompare(b.name, "id"),
  );
  const activeCount = (id: number) =>
    players.filter((player) => player.teamId === id && player.isActive).length;
  const player = players.find(({ id }) => String(id) === playerId) ?? null;
  const isFull = (id: number) =>
    limit !== null && Boolean(player?.isActive) && activeCount(id) >= limit;
  const sizeLabel = (id: number) =>
    limit === null
      ? `${activeCount(id)} pemain aktif`
      : `${activeCount(id)} dari ${limit} pemain aktif`;

  async function saveLimit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    await limitSave.run(async () => {
      const result = await sendAdmin<{ squadLimit: number | null }>(
        "PUT",
        "transfer/batas",
        { squadLimit: limitInput },
      );
      if (!result.ok) return result.failure;
      setLimit(result.data.squadLimit);
      refresh();
      setMessage(
        result.data.squadLimit === null
          ? "Batas pemain dihapus. Tim boleh menerima pemain tanpa batas."
          : `Batas pemain disimpan: ${result.data.squadLimit} pemain aktif per tim.`,
      );
      return null;
    });
  }

  async function transfer(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    await transferSave.run(async () => {
      const result = await sendAdmin<{ transfer: Transfer }>(
        "POST",
        "transfer",
        {
          playerId,
          teamId,
        },
      );
      if (!result.ok) return result.failure;
      const saved = result.data.transfer;
      setPlayers((current) =>
        current.map((item) =>
          item.id === saved.playerId
            ? { ...item, teamId: saved.toTeam.id }
            : item,
        ),
      );
      setTransfers((current) => [saved, ...current]);
      setPlayerId("");
      setTeamId("");
      refresh();
      setMessage(`${saved.playerName} pindah ke ${saved.toTeam.name}.`);
      return null;
    });
  }

  const errors = transferSave.failure?.errors ?? {};

  return (
    <>
      <h1 className="title-page">Bursa transfer</h1>
      <p className="mt-2 text-lg text-muted">{seasonName}</p>
      <div className="mt-6 bg-tint px-4 py-4 sm:px-6">
        <WindowNote window={window} />
      </div>
      <p role="status" className="my-4 min-h-6 font-semibold text-navy">
        {message}
      </p>

      <section aria-labelledby="judul-pindah">
        <h2 id="judul-pindah" className="title-section">
          Pindahkan pemain
        </h2>
        {window.open ? (
          <form onSubmit={transfer} noValidate className="mt-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="playerId" label="Pemain" error={errors.playerId}>
                {(props) => (
                  <select
                    {...props}
                    value={playerId}
                    onChange={(event) => {
                      setPlayerId(event.target.value);
                      setTeamId("");
                      transferSave.clear();
                    }}
                  >
                    <option value="">Pilih pemain</option>
                    {sortedTeams.map((team) => (
                      <optgroup key={team.id} label={team.name}>
                        {players
                          .filter((item) => item.teamId === team.id)
                          .sort((a, b) => a.name.localeCompare(b.name, "id"))
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                              {item.isActive ? "" : " (nonaktif)"}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                )}
              </Field>
              <Field
                name="teamId"
                label="Pindah ke"
                error={errors.teamId}
                hint={
                  limit === null
                    ? "Tanpa batas pemain per tim."
                    : "Tim yang sudah penuh tidak bisa dipilih."
                }
              >
                {(props) => (
                  <select
                    {...props}
                    value={teamId}
                    disabled={!player}
                    onChange={(event) => {
                      setTeamId(event.target.value);
                      transferSave.clear();
                    }}
                  >
                    <option value="">
                      {player ? "Pilih tim tujuan" : "Pilih pemain dulu"}
                    </option>
                    {sortedTeams
                      .filter((team) => team.id !== player?.teamId)
                      .map((team) => (
                        <option
                          key={team.id}
                          value={team.id}
                          disabled={isFull(team.id)}
                        >
                          {team.name}, {sizeLabel(team.id)}
                          {isFull(team.id) ? " (penuh)" : ""}
                        </option>
                      ))}
                  </select>
                )}
              </Field>
            </div>
            <button
              type="submit"
              disabled={transferSave.isSaving || !player || !teamId}
              className={`${primaryButton} mt-5`}
            >
              {transferSave.isSaving ? "Memindahkan..." : "Pindahkan pemain"}
            </button>
            {transferSave.failure && !transferSave.failure.errors ? (
              <SaveError failure={transferSave.failure} />
            ) : null}
          </form>
        ) : (
          <p className="mt-3 text-muted">
            Form pindah tim muncul lagi saat bursa dibuka.
          </p>
        )}
      </section>

      <section aria-labelledby="judul-batas" className="mt-12">
        <h2 id="judul-batas" className="title-section">
          Batas pemain per tim
        </h2>
        <form onSubmit={saveLimit} noValidate className="mt-4 max-w-md">
          <Field
            name="squadLimit"
            label="Pemain aktif maksimal per tim"
            error={limitSave.failure?.errors?.squadLimit}
            hint="Kosongkan untuk tanpa batas. Pemain nonaktif tidak dihitung. Batas hanya dicek di tim tujuan saat pemain pindah."
          >
            {(props) => (
              <input
                {...props}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_SQUAD_LIMIT}
                value={limitInput}
                onChange={(event) => {
                  setLimitInput(event.target.value);
                  limitSave.clear();
                }}
              />
            )}
          </Field>
          <button
            type="submit"
            disabled={limitSave.isSaving}
            className={`${primaryButton} mt-4`}
          >
            {limitSave.isSaving ? "Menyimpan..." : "Simpan batas"}
          </button>
          {limitSave.failure && !limitSave.failure.errors ? (
            <SaveError failure={limitSave.failure} />
          ) : null}
        </form>
        <ul className="mt-6 border-t-2 border-navy">
          {sortedTeams.map((team) => (
            <li
              key={team.id}
              className="flex items-center justify-between gap-4 border-b border-line py-3"
            >
              <span className="font-semibold">
                <TeamLabel team={team} />
              </span>
              <span
                className={`shrink-0 tabular-nums ${limit !== null && activeCount(team.id) >= limit ? "font-semibold text-navy" : "text-muted"}`}
              >
                {sizeLabel(team.id)}
                {limit !== null && activeCount(team.id) >= limit
                  ? ", penuh"
                  : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="judul-riwayat" className="mt-12">
        <h2 id="judul-riwayat" className="title-section">
          Riwayat pindah tim
        </h2>
        {transfers.length > 0 ? (
          <div className="mt-4">
            <TransferList transfers={transfers} />
          </div>
        ) : (
          <div className="mt-4 border-y border-line py-6">
            <p className="font-semibold">
              Belum ada pemain yang pindah musim ini.
            </p>
            <p className="mt-1 text-muted">
              Setiap pindah tim dari form di atas tercatat di sini dan di
              halaman Klasemen.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
