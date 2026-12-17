"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { AgendaForm } from "@/components/admin/agenda-form";
import { CATEGORY_LABEL } from "@/lib/agenda";
import { formatLongDay, formatTime, todayInJakarta } from "@/lib/format";
import type { AgendaItem } from "@/lib/types";

const buttonClass =
  "min-h-11 rounded-[4px] border-2 px-4 font-semibold active:opacity-80";
const secondaryClass = `${buttonClass} border-line bg-white text-navy hover:border-navy`;
const primaryClass = `${buttonClass} border-navy bg-navy text-white hover:bg-ink`;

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
  onDelete: () => void;
}) {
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
            if (event.key === "Escape") onCancelDelete();
          }}
          className="flex shrink-0 flex-wrap items-center gap-3"
        >
          <span className="w-full font-semibold sm:w-auto">
            Hapus kegiatan ini?
          </span>
          <button
            type="button"
            autoFocus
            onClick={onCancelDelete}
            className={secondaryClass}
          >
            Tidak
          </button>
          <button type="button" onClick={onDelete} className={primaryClass}>
            Ya, hapus
          </button>
        </div>
      ) : (
        <div key="aksi" className="flex shrink-0 gap-3">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Ubah ${item.title}`}
            className={secondaryClass}
          >
            Ubah
          </button>
          <button
            type="button"
            id={`hapus-${item.id}`}
            onClick={onAskDelete}
            aria-label={`Hapus ${item.title}`}
            className={secondaryClass}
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
  // TODO: ganti state ini dengan Server Action pada task backend Agenda.
  const [items, setItems] = useState(initialItems);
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

  // Tombol yang tadi difokus sudah hilang, jadi fokus dipindah ke judul halaman.
  function finish(text: string) {
    setEditing(null);
    setConfirmingId(null);
    setMessage(text);
    headingRef.current?.focus();
  }

  function save(data: Omit<AgendaItem, "id">) {
    if (editing === "new") {
      setItems((current) => [
        ...current,
        { ...data, id: Math.max(0, ...current.map(({ id }) => id)) + 1 },
      ]);
      finish(`"${data.title}" ditambahkan.`);
    } else {
      setItems((current) =>
        current.map((item) =>
          item.id === editing ? { ...data, id: item.id } : item,
        ),
      );
      finish(`"${data.title}" diperbarui.`);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-5xl leading-none font-bold text-navy outline-none sm:text-6xl"
        >
          Kelola kegiatan
        </h1>
        {editing === null ? (
          <button
            type="button"
            onClick={() => open("new")}
            className={primaryClass}
          >
            Tambah kegiatan
          </button>
        ) : null}
      </div>
      <p className="mt-2 max-w-prose text-lg text-muted">
        Latihan, kumpul tim, dan acara liga. Pertandingan dan tagihan masuk ke
        agenda dengan sendirinya.
      </p>
      <p role="status" className="my-4 min-h-6 font-semibold text-navy">
        {message}
      </p>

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
                    onDelete={() => {
                      setItems((current) =>
                        current.filter(({ id }) => id !== item.id),
                      );
                      finish(`"${item.title}" dihapus.`);
                    }}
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
