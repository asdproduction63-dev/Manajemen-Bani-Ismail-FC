"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { AgendaForm } from "@/components/admin/agenda-form";
import { ManagerHeader } from "@/components/admin/manager-header";
import { SaveError } from "@/components/admin/save-error";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { useSave, useServerData } from "@/components/admin/use-save";
import { sendAdmin, type SaveResult } from "@/lib/admin-api";
import { CATEGORY_LABEL } from "@/lib/agenda";
import type { AgendaFormValues } from "@/lib/agenda-form";
import { formatLongDay, formatTime, todayInJakarta } from "@/lib/format";
import type { AgendaItem } from "@/lib/types";

function formatRange({ startAt, endAt }: AgendaItem) {
  const start = `${formatLongDay(startAt)}, ${formatTime(startAt)}`;
  if (!endAt) return start;
  const sameDay =
    todayInJakarta(new Date(startAt)) === todayInJakarta(new Date(endAt));
  return `${start} sampai ${sameDay ? "" : `${formatLongDay(endAt)}, `}${formatTime(endAt)}`;
}

function ItemRow({
  item,
  isConfirming,
  onEdit,
  onAskDelete,
  onCancelDelete,
  onDelete,
}: {
  item: AgendaItem;
  isConfirming: boolean;
  onEdit: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => Promise<SaveResult>;
}) {
  const { isSaving, failure, run } = useSave();
  return (
    <li className="flex flex-col gap-3 border-b border-line py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-muted">
          {CATEGORY_LABEL[item.category]}
        </p>
        <h3 className="font-display text-xl leading-tight font-semibold break-words">
          {item.title}
        </h3>
        <p>{formatRange(item)}</p>
        {item.location ? (
          <p className="text-sm break-words text-muted">{item.location}</p>
        ) : null}
        {item.description ? (
          <p className="text-sm break-words text-muted">{item.description}</p>
        ) : null}
      </div>
      {isConfirming ? (
        // Key berbeda supaya tombol dipasang baru dan autoFocus berjalan.
        <div
          key="konfirmasi"
          role="group"
          aria-label={`Hapus ${item.title}?`}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !isSaving) onCancelDelete();
          }}
          className="flex flex-wrap items-center gap-3 sm:max-w-sm"
        >
          <span className="w-full font-semibold sm:w-auto">
            Hapus kegiatan ini?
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
        <div key="aksi" className="flex shrink-0 gap-3">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Ubah ${item.title}`}
            className={secondaryButton}
          >
            Ubah
          </button>
          <button
            type="button"
            id={`hapus-${item.id}`}
            onClick={onAskDelete}
            aria-label={`Hapus ${item.title}`}
            className={secondaryButton}
          >
            Hapus
          </button>
        </div>
      )}
    </li>
  );
}

export function AgendaManager({
  initialItems,
  today,
}: {
  initialItems: AgendaItem[];
  /** YYYY-MM-DD, WIB. */
  today: string;
}) {
  const {
    data: items,
    setData: setItems,
    refresh,
  } = useServerData(initialItems);
  /** "new" untuk form kosong, angka untuk id yang sedang diubah. */
  const [editing, setEditing] = useState<"new" | number | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  const sorted = [...items].sort(
    (a, b) => Date.parse(a.startAt) - Date.parse(b.startAt),
  );
  const isPast = (item: AgendaItem) =>
    todayInJakarta(new Date(item.endAt ?? item.startAt)) < today;
  const groups = [
    { label: "Akan datang", items: sorted.filter((item) => !isPast(item)) },
    { label: "Sudah lewat", items: sorted.filter(isPast).reverse() },
  ].filter((group) => group.items.length > 0);

  function open(target: "new" | number) {
    setMessage("");
    setConfirmingId(null);
    setEditing(target);
  }

  function finish(text: string) {
    setEditing(null);
    setConfirmingId(null);
    setMessage(text);
    headingRef.current?.focus();
  }

  async function save(values: AgendaFormValues): Promise<SaveResult> {
    const isNew = editing === "new";
    const result = await sendAdmin<{ item: AgendaItem }>(
      isNew ? "POST" : "PUT",
      isNew ? "agenda" : `agenda/${editing}`,
      values,
    );
    if (!result.ok) return result.failure;
    const { item } = result.data;
    setItems((current) => [
      ...current.filter(({ id }) => id !== item.id),
      item,
    ]);
    refresh();
    finish(`"${item.title}" ${isNew ? "ditambahkan" : "diperbarui"}.`);
    return null;
  }

  async function remove(item: AgendaItem): Promise<SaveResult> {
    const result = await sendAdmin("DELETE", `agenda/${item.id}`);
    if (!result.ok) return result.failure;
    setItems((current) => current.filter(({ id }) => id !== item.id));
    refresh();
    finish(`"${item.title}" dihapus.`);
    return null;
  }

  return (
    <>
      <ManagerHeader
        ref={headingRef}
        title="Kelola kegiatan"
        addLabel="Tambah kegiatan"
        onAdd={editing === null ? () => open("new") : null}
        message={message}
      >
        <p className="mt-2 max-w-prose text-lg text-muted">
          Latihan, kumpul tim, dan acara liga. Pertandingan dan tagihan masuk ke
          agenda dengan sendirinya.
        </p>
      </ManagerHeader>

      {editing !== null ? (
        <AgendaForm
          key={editing}
          item={items.find(({ id }) => id === editing) ?? null}
          onSave={save}
          onCancel={() => finish("")}
        />
      ) : groups.length > 0 ? (
        <div className="space-y-10">
          {groups.map((group) => (
            <section key={group.label} aria-label={group.label}>
              <h2 className="border-b-2 border-navy pb-2 font-display text-3xl leading-none font-bold text-navy">
                {group.label}
              </h2>
              <ul>
                {group.items.map((item) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    isConfirming={confirmingId === item.id}
                    onEdit={() => open(item.id)}
                    onAskDelete={() => {
                      setMessage("");
                      setConfirmingId(item.id);
                    }}
                    onCancelDelete={() => {
                      flushSync(() => setConfirmingId(null));
                      document.getElementById(`hapus-${item.id}`)?.focus();
                    }}
                    onDelete={() => remove(item)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="border-y border-line py-6">
          <p className="font-semibold">Belum ada kegiatan.</p>
          <p className="mt-1 text-muted">
            Pilih Tambah kegiatan untuk membuat yang pertama.
          </p>
        </div>
      )}
    </>
  );
}
