import type { ReactNode, Ref } from "react";

import { primaryButton } from "@/components/admin/styles";

/** Judul halaman admin, tombol tambah, dan pesan hasil aksi terakhir. */
export function ManagerHeader({
  ref,
  title,
  addLabel,
  onAdd,
  message,
  children,
}: {
  /** Judul menerima fokus setelah form ditutup, karena tombol asalnya sudah hilang. */
  ref: Ref<HTMLHeadingElement>;
  title: string;
  addLabel: string;
  /** null saat form sedang terbuka. */
  onAdd: (() => void) | null;
  message: string;
  children?: ReactNode;
}) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1
          ref={ref}
          tabIndex={-1}
          className="font-display text-5xl leading-none font-bold text-navy outline-none sm:text-6xl"
        >
          {title}
        </h1>
        {onAdd ? (
          <button type="button" onClick={onAdd} className={primaryButton}>
            {addLabel}
          </button>
        ) : null}
      </div>
      {children}
      <p role="status" className="my-4 min-h-6 font-semibold text-navy">
        {message}
      </p>
    </>
  );
}
