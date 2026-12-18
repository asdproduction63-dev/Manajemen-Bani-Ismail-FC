"use client";

import { useState } from "react";
import { flushSync } from "react-dom";

import { Field } from "@/components/admin/field";
import { SaveError } from "@/components/admin/save-error";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { TeamColor } from "@/components/team-label";
import { useSave } from "@/components/admin/use-save";
import type { SaveResult } from "@/lib/admin-api";
import { SHARE_NOTES_MAX } from "@/lib/bill-shares";
import { formatLongDay, formatRupiah, formatTime } from "@/lib/format";
import type { BillShare } from "@/lib/types";

export type SharePayment =
  { status: "paid"; notes: string } | { status: "unpaid" };

/** Satu peserta di detail tagihan admin, dengan tanda lunas dan pembatalannya. */
export function AdminShareRow({
  share,
  canEdit,
  onSave,
}: {
  share: BillShare;
  /** false untuk tagihan yang sudah ditutup atau dibatalkan. */
  canEdit: boolean;
  onSave: (payment: SharePayment) => Promise<SaveResult>;
}) {
  const [isAsking, setIsAsking] = useState(false);
  const { isSaving, failure, run, clear } = useSave();
  const isPaid = share.status === "paid";
  const buttonId = `bayar-${share.id}`;

  // Panel hilang saat ditutup, jadi fokus kembali ke tombol baris ini.
  function close() {
    flushSync(() => setIsAsking(false));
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
            onClick={() => {
              clear();
              setIsAsking(true);
            }}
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
          onSubmit={async (event) => {
            event.preventDefault();
            if (isSaving) return;
            const notes = String(
              new FormData(event.currentTarget).get("notes") ?? "",
            ).trim();
            const failed = await run(() =>
              onSave(isPaid ? { status: "unpaid" } : { status: "paid", notes }),
            );
            if (!failed) close();
          }}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            if (!isSaving) close();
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
          <SaveError failure={failure} />
          <div className="mt-4 flex flex-wrap gap-3">
            {isPaid ? (
              <>
                <button
                  type="button"
                  autoFocus
                  disabled={isSaving}
                  onClick={close}
                  className={secondaryButton}
                >
                  Tidak jadi
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className={primaryButton}
                >
                  {isSaving ? "Menyimpan..." : "Ya, batalkan lunas"}
                </button>
              </>
            ) : (
              <>
                <button
                  type="submit"
                  disabled={isSaving}
                  className={primaryButton}
                >
                  {isSaving
                    ? "Menyimpan..."
                    : `Lunas ${formatRupiah(share.amount)}`}
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={close}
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
