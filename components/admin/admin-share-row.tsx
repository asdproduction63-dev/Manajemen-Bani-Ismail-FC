"use client";

import { useState } from "react";
import { flushSync } from "react-dom";

import { Field } from "@/components/admin/field";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { TeamColor } from "@/components/team-label";
import { SHARE_NOTES_MAX } from "@/lib/bill-shares";
import { formatLongDay, formatRupiah, formatTime } from "@/lib/format";
import type { BillShare } from "@/lib/types";

/** Satu peserta di detail tagihan admin, dengan tanda lunas dan pembatalannya. */
export function AdminShareRow({
  share,
  canEdit,
  onPaid,
  onUnpaid,
}: {
  share: BillShare;
  /** false untuk tagihan yang sudah ditutup atau dibatalkan. */
  canEdit: boolean;
  onPaid: (notes: string | null) => void;
  onUnpaid: () => void;
}) {
  const [isAsking, setIsAsking] = useState(false);
  const isPaid = share.status === "paid";
  const buttonId = `bayar-${share.id}`;

  // Panel hilang saat ditutup, jadi fokus kembali ke tombol baris ini.
  function close(action?: () => void) {
    flushSync(() => {
      setIsAsking(false);
      action?.();
    });
    document.getElementById(buttonId)?.focus();
  }

  return (
    <li className="border-b border-line py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold">
            <TeamColor color={share.team?.color ?? null} />
            <span className="min-w-0 break-words">{share.name}</span>
          </p>
          <p className="tabular-nums">{formatRupiah(share.amount)}</p>
          <p className="text-sm text-muted">
            {isPaid && share.paidAt
              ? `Lunas, dikonfirmasi ${formatLongDay(share.paidAt)} pukul ${formatTime(share.paidAt)}`
              : "Belum bayar"}
          </p>
          {share.notes ? (
            <p className="text-sm break-words text-muted">
              Catatan: {share.notes}
            </p>
          ) : null}
        </div>
        {canEdit && !isAsking ? (
          <button
            id={buttonId}
            type="button"
            onClick={() => setIsAsking(true)}
            aria-label={`${isPaid ? "Batalkan lunas" : "Tandai lunas"} ${share.name}`}
            className={isPaid ? secondaryButton : primaryButton}
          >
            {isPaid ? "Batalkan lunas" : "Tandai lunas"}
          </button>
        ) : null}
      </div>
      {isAsking ? (
        <form
          aria-label={`${isPaid ? "Batalkan lunas" : "Tandai lunas"} ${share.name}`}
          onSubmit={(event) => {
            event.preventDefault();
            const notes = String(
              new FormData(event.currentTarget).get("notes") ?? "",
            ).trim();
            close(isPaid ? onUnpaid : () => onPaid(notes || null));
          }}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            close();
          }}
          className="mt-3 bg-tint p-4"
        >
          {isPaid ? (
            <p className="font-semibold">
              {share.name} akan kembali tercatat belum bayar. Waktu
              konfirmasinya dihapus.
            </p>
          ) : (
            <Field
              name="notes"
              label="Catatan (boleh kosong)"
              hint="Tampil untuk umum, mis. cara bayar."
            >
              {(props) => (
                <input
                  {...props}
                  autoFocus
                  type="text"
                  maxLength={SHARE_NOTES_MAX}
                  defaultValue={share.notes ?? ""}
                />
              )}
            </Field>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            {isPaid ? (
              <>
                <button
                  type="button"
                  autoFocus
                  onClick={() => close()}
                  className={secondaryButton}
                >
                  Tidak jadi
                </button>
                <button type="submit" className={primaryButton}>
                  Ya, batalkan lunas
                </button>
              </>
            ) : (
              <>
                <button type="submit" className={primaryButton}>
                  Lunas {formatRupiah(share.amount)}
                </button>
                <button
                  type="button"
                  onClick={() => close()}
                  className={secondaryButton}
                >
                  Tidak jadi
                </button>
              </>
            )}
          </div>
        </form>
      ) : null}
    </li>
  );
}
