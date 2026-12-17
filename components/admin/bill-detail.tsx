"use client";

import { AdminShareRow } from "@/components/admin/admin-share-row";
import { BillStatusActions } from "@/components/admin/bill-status-actions";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { PaymentProgress } from "@/components/patungan/payment-progress";
import { summarizeShares } from "@/lib/bills";
import { formatDate, formatRupiah } from "@/lib/format";
import type { AdminBill, BillShare } from "@/lib/types";

/** Detail satu tagihan di panel admin, tempat pembayaran peserta dikonfirmasi. */
export function BillDetail({
  bill,
  onChangeShare,
  onEdit,
  onEditShares,
  onChangeStatus,
  onClose,
}: {
  bill: AdminBill;
  onChangeShare: (share: BillShare) => void;
  onEdit: () => void;
  onEditShares: () => void;
  onChangeStatus: (status: AdminBill["status"]) => void;
  onClose: () => void;
}) {
  const summary = summarizeShares(bill.shares);
  const canEdit = bill.status === "open";
  const unit = bill.splitMethod === "per_team" ? "tim" : "orang";

  return (
    <section
      aria-labelledby="judul-detail"
      className="border-y-2 border-navy py-6"
    >
      <button
        type="button"
        autoFocus
        onClick={onClose}
        className={secondaryButton}
      >
        Kembali ke daftar
      </button>
      <h2
        id="judul-detail"
        className="mt-5 font-display text-3xl leading-none font-bold break-words text-navy sm:text-4xl"
      >
        {bill.title}
      </h2>
      {bill.description ? (
        <p className="mt-2 max-w-prose break-words text-muted">
          {bill.description}
        </p>
      ) : null}
      <p className="mt-2">
        {bill.dueDate
          ? `Batas waktu ${formatDate(bill.dueDate)}`
          : "Tanpa batas waktu"}
      </p>
      <p>Total biaya {formatRupiah(bill.totalAmount)}</p>
      {canEdit ? (
        <button
          type="button"
          onClick={onEdit}
          className={`${secondaryButton} mt-4`}
        >
          Ubah tagihan
        </button>
      ) : null}

      {bill.shares.length > 0 ? (
        <>
          <div className="mt-5 max-w-xl">
            <PaymentProgress summary={summary} />
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b-2 border-navy pb-2">
            <h3 className="font-display text-2xl leading-none font-bold text-navy">
              {summary.paidCount} dari {summary.count} {unit} lunas
            </h3>
            {canEdit ? (
              <button
                type="button"
                onClick={onEditShares}
                className={secondaryButton}
              >
                Atur peserta
              </button>
            ) : null}
          </div>
          <ul>
            {bill.shares.map((share) => (
              <AdminShareRow
                key={share.id}
                share={share}
                canEdit={canEdit}
                onPaid={(notes) =>
                  onChangeShare({
                    ...share,
                    status: "paid",
                    paidAt: new Date().toISOString(),
                    notes,
                  })
                }
                onUnpaid={() =>
                  onChangeShare({ ...share, status: "unpaid", paidAt: null })
                }
              />
            ))}
          </ul>
        </>
      ) : (
        <div className="mt-5">
          <p className="font-semibold">Belum ada peserta.</p>
          {canEdit ? (
            <button
              type="button"
              onClick={onEditShares}
              className={`${primaryButton} mt-3`}
            >
              Atur peserta
            </button>
          ) : null}
        </div>
      )}
      <BillStatusActions bill={bill} onChange={onChangeStatus} />
    </section>
  );
}
