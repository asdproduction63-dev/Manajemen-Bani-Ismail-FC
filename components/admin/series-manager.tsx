"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { LineupEditor } from "@/components/admin/lineup-editor";
import { ManagerHeader } from "@/components/admin/manager-header";
import { SaveError } from "@/components/admin/save-error";
import { SeriesForm } from "@/components/admin/series-form";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { useSave, useServerData } from "@/components/admin/use-save";
import { sendAdmin, type SaveResult } from "@/lib/admin-api";
import type { SeriesAdminData } from "@/lib/data/series";
import { formatLongDay, formatTime } from "@/lib/format";
import type { SeriesInfo } from "@/lib/series";
import type { LineupInput, SeriesFormValues } from "@/lib/series-form";

type Editing =
  { kind: "info"; id: number | "new" } | { kind: "lineup"; id: number } | null;

function SeriesRow({
  series,
  isConfirming,
  onEditInfo,
  onEditLineup,
  onAskDelete,
  onCancelDelete,
  onDelete,
}: {
  series: SeriesInfo;
  isConfirming: boolean;
  onEditInfo: () => void;
  onEditLineup: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => Promise<SaveResult>;
}) {
  const { isSaving, failure, run } = useSave();
  const players = series.lineup.filter((entry) => entry.teamId !== null).length;
  const reserves = series.lineup.length - players;
  return (
    <li className="flex flex-col gap-3 border-b border-line py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <h3 className="font-display text-xl leading-tight font-semibold break-words">
          {series.title}
        </h3>
        <p>
          {formatLongDay(series.startAt)}, {formatTime(series.startAt)}
          {series.endAt ? `–${formatTime(series.endAt)}` : ""} WIB
        </p>
        <p className="text-sm text-muted">
          {series.venue ?? "Lokasi belum diisi"}.{" "}
          {players > 0
            ? `${players} pemain di susunan${reserves > 0 ? `, ${reserves} cadangan` : ""}.`
            : "Susunan belum diisi."}
        </p>
      </div>
      {isConfirming ? (
        <div
          key="konfirmasi"
          role="group"
          aria-label={`Hapus ${series.title}?`}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !isSaving) onCancelDelete();
          }}
          className="flex flex-wrap items-center gap-3 sm:max-w-sm"
        >
          <span className="w-full font-semibold sm:w-auto">
            Hapus info dan susunan series ini? Laganya tidak ikut terhapus.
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
        <div key="aksi" className="flex shrink-0 flex-wrap gap-3">
          <button
            type="button"
            onClick={onEditLineup}
            aria-label={`Atur susunan ${series.title}`}
            className={secondaryButton}
          >
            Susunan
          </button>
          <button
            type="button"
            onClick={onEditInfo}
            aria-label={`Ubah info ${series.title}`}
            className={secondaryButton}
          >
            Ubah info
          </button>
          <button
            type="button"
            id={`hapus-series-${series.id}`}
            onClick={onAskDelete}
            aria-label={`Hapus ${series.title}`}
            className={secondaryButton}
          >
            Hapus
          </button>
        </div>
      )}
    </li>
  );
}

export function SeriesManager({ initial }: { initial: SeriesAdminData }) {
  const { data, setData, refresh } = useServerData(initial);
  const [editing, setEditing] = useState<Editing>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  const current =
    editing && editing.id !== "new"
      ? (data.series.find(({ id }) => id === editing.id) ?? null)
      : null;

  function open(next: Editing) {
    setMessage("");
    setConfirmingId(null);
    setEditing(next);
  }

  function finish(text: string) {
    setEditing(null);
    setConfirmingId(null);
    setMessage(text);
    headingRef.current?.focus();
  }

  function store(series: SeriesInfo) {
    setData((state) => ({
      ...state,
      series: [
        ...state.series.filter(({ id }) => id !== series.id),
        series,
      ].sort((a, b) => b.playDate.localeCompare(a.playDate)),
    }));
    refresh();
  }

  async function saveInfo(values: SeriesFormValues): Promise<SaveResult> {
    const isNew = editing?.id === "new";
    const result = await sendAdmin<{ series: SeriesInfo }>(
      isNew ? "POST" : "PUT",
      isNew ? "series" : `series/${editing?.id}`,
      values,
    );
    if (!result.ok) return result.failure;
    store(result.data.series);
    finish(
      `Info ${result.data.series.title} ${isNew ? "ditambahkan" : "diperbarui"}.`,
    );
    return null;
  }

  async function saveLineup(input: LineupInput): Promise<SaveResult> {
    const result = await sendAdmin<{ series: SeriesInfo }>(
      "PUT",
      `series/${editing?.id}/susunan`,
      input,
    );
    if (!result.ok) return result.failure;
    store(result.data.series);
    finish(`Susunan ${result.data.series.title} disimpan.`);
    return null;
  }

  async function remove(series: SeriesInfo): Promise<SaveResult> {
    const result = await sendAdmin("DELETE", `series/${series.id}`);
    if (!result.ok) return result.failure;
    setData((state) => ({
      ...state,
      series: state.series.filter(({ id }) => id !== series.id),
    }));
    refresh();
    finish(`${series.title} dihapus.`);
    return null;
  }

  return (
    <>
      <ManagerHeader
        ref={headingRef}
        title="Kelola series"
        addLabel="Tambah series"
        onAdd={
          editing === null ? () => open({ kind: "info", id: "new" }) : null
        }
        message={message}
      >
        <p className="mt-2 max-w-prose text-lg text-muted">
          Info hari main: jam lapangan, lokasi, HTM, susunan tim, dan catatan.
          Series terdekat tampil di Beranda dan Jadwal.
        </p>
      </ManagerHeader>

      {editing?.kind === "info" ? (
        <SeriesForm
          key={String(editing.id)}
          series={current}
          onSave={saveInfo}
          onCancel={() => finish("")}
        />
      ) : editing?.kind === "lineup" && current ? (
        <LineupEditor
          key={current.id}
          series={current}
          teams={data.teams}
          players={data.players}
          signups={data.signups[current.id] ?? []}
          onSave={saveLineup}
          onCancel={() => finish("")}
        />
      ) : data.series.length > 0 ? (
        <ul>
          {data.series.map((series) => (
            <SeriesRow
              key={series.id}
              series={series}
              isConfirming={confirmingId === series.id}
              onEditInfo={() => open({ kind: "info", id: series.id })}
              onEditLineup={() => open({ kind: "lineup", id: series.id })}
              onAskDelete={() => {
                setMessage("");
                setConfirmingId(series.id);
              }}
              onCancelDelete={() => {
                flushSync(() => setConfirmingId(null));
                document.getElementById(`hapus-series-${series.id}`)?.focus();
              }}
              onDelete={() => remove(series)}
            />
          ))}
        </ul>
      ) : (
        <div className="border-y border-line py-6">
          <p className="font-semibold">Belum ada info series.</p>
          <p className="mt-1 text-muted">
            Pilih Tambah series untuk mengisi info hari main berikutnya.
          </p>
        </div>
      )}
    </>
  );
}
