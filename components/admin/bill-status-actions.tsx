"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { ConfirmBox } from "@/components/admin/confirm-box";
import { SaveError } from "@/components/admin/save-error";
import { secondaryButton } from "@/components/admin/styles";
import { useSave } from "@/components/admin/use-save";
import type { SaveResult } from "@/lib/admin-api";
import { NEXT_BILL_STATUS, summarizeShares } from "@/lib/bills";
import { formatRupiah } from "@/lib/format";
import type { AdminBill } from "@/lib/types";

type Status = AdminBill["status"];

const STATUS_TEXT: Record<Status, string> = {
  open: "Tagihan ini terbuka dan tampil di halaman Patungan.",
  closed: "Tagihan ini sudah ditutup. Masih tampil di halaman Patungan.",
  cancelled: "Tagihan ini dibatalkan dan tidak tampil di halaman Patungan.",
};

const ACTION_LABEL: Record<Status, string> = {
  open: "Buka lagi",
  closed: "Tutup tagihan",
  cancelled: "Batalkan tagihan",
};

function questionFor(bill: AdminBill, next: Status) {
  const { collected, total } = summarizeShares(bill.shares);
  if (next === "open")
    return "Buka lagi tagihan ini? Pembayarannya bisa diubah lagi.";
  if (next === "closed")
    return collected < total
      ? `Tutup tagihan ini? Masih kurang ${formatRupiah(total - collected)} dan tidak akan ditagih lagi.`
      : "Tutup tagihan ini? Pembayarannya tidak bisa diubah lagi.";
  return collected > 0
    ? `Batalkan tagihan ini? ${formatRupiah(collected)} sudah dibayar peserta. Catatannya tetap ada, tetapi pengembalian uang diurus di luar aplikasi.`
    : "Batalkan tagihan ini? Tagihan hilang dari halaman Patungan.";
}

/** Menutup, membatalkan, atau membuka lagi tagihan. Semua dengan konfirmasi. */
export function BillStatusActions({
  bill,
  onChange,
}: {
  bill: AdminBill;
  onChange: (status: Status) => Promise<SaveResult>;
}) {
  const [asking, setAsking] = useState<Status | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { isSaving, failure, run } = useSave();

  // Tombol konfirmasi hilang, jadi fokus pindah ke judul bagian ini.
  function close() {
    flushSync(() => setAsking(null));
    headingRef.current?.focus();
  }

  return (
    <section
      aria-labelledby="judul-status"
      className="mt-10"
      onKeyDown={(event) => {
        if (event.key === "Escape" && asking) close();
      }}
    >
      <h3
        id="judul-status"
        ref={headingRef}
        tabIndex={-1}
        className="border-b-2 border-navy pb-2 font-display text-2xl leading-none font-bold text-navy outline-none"
      >
        Status tagihan
      </h3>
      <p className="mt-3">{STATUS_TEXT[bill.status]}</p>
      {asking ? (
        <ConfirmBox
          question={questionFor(bill, asking)}
          backLabel="Tidak jadi"
          confirmLabel={`Ya, ${ACTION_LABEL[asking].toLowerCase()}`}
          onBack={close}
          onConfirm={() => {
            close();
            run(() => onChange(asking));
          }}
        />
      ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          {NEXT_BILL_STATUS[bill.status].map((status) => (
            <button
              key={status}
              type="button"
              disabled={isSaving}
              onClick={() => setAsking(status)}
              className={secondaryButton}
            >
              {ACTION_LABEL[status]}
            </button>
          ))}
        </div>
      )}
      {isSaving ? (
        <p role="status" className="mt-3 font-semibold text-navy">
          Menyimpan...
        </p>
      ) : null}
      <SaveError failure={failure} />
    </section>
  );
}
