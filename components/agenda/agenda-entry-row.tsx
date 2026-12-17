import Link from "next/link";

import type { AgendaEntry, AgendaKind } from "@/lib/agenda";

/** Navy penuh, garis navy, dan abu kebiruan; label teks selalu ikut tampil. */
const KIND_STYLE: Record<AgendaKind, string> = {
  pertandingan: "border-navy bg-navy text-white",
  tagihan: "border-navy bg-white text-navy",
  kegiatan: "border-line bg-line text-navy",
};

export function AgendaEntryRow({ entry }: { entry: AgendaEntry }) {
  const content = (
    <>
      <span className="col-start-1 row-start-1 font-display text-xl leading-tight font-bold text-navy tabular-nums sm:pt-0.5">
        {entry.time ?? "Seharian"}
      </span>
      <span className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1">
        <span
          className={`block font-display text-xl leading-tight font-semibold break-words ${entry.href ? "underline decoration-2 underline-offset-4 group-hover:decoration-4" : ""}`}
        >
          {entry.title}
        </span>
        {entry.detail ? (
          <span className="block text-sm break-words text-muted">
            {entry.detail}
          </span>
        ) : null}
      </span>
      <span className="col-start-2 row-start-1 justify-self-end sm:col-start-3">
        <span
          className={`inline-flex rounded-[4px] border-2 px-2 py-0.5 text-sm font-semibold ${KIND_STYLE[entry.kind]}`}
        >
          {entry.label}
        </span>
      </span>
    </>
  );
  // HP: jam dan penanda di baris pertama, judul di bawahnya.
  const layout =
    "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 py-3 sm:grid-cols-[10rem_minmax(0,1fr)_auto]";

  return (
    <li className="border-b border-line">
      {entry.href ? (
        <Link
          href={entry.href}
          className={`${layout} group hover:bg-tint active:bg-line`}
        >
          {content}
        </Link>
      ) : (
        <div className={layout}>{content}</div>
      )}
    </li>
  );
}
