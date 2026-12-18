"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { AdminBillRow } from "@/components/admin/admin-bill-row";
import type { SharePayment } from "@/components/admin/admin-share-row";
import { BillDetail } from "@/components/admin/bill-detail";
import { BillForm } from "@/components/admin/bill-form";
import { ManagerHeader } from "@/components/admin/manager-header";
import { SharePicker } from "@/components/admin/share-picker";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { useServerData } from "@/components/admin/use-save";
import { sendAdmin, type SaveResult } from "@/lib/admin-api";
import { listParticipants, type ShareDraft } from "@/lib/bill-shares";
import { amountDue, groupBillsForAdmin, summarizeShares } from "@/lib/bills";
import type { BillFormValues } from "@/lib/bill-form";
import { formatRupiah } from "@/lib/format";
import type { AdminBill, BillShare, Match, Player, Team } from "@/lib/types";

type Editing =
  | { form: "new" }
  | { form: "detail"; id: number }
  /** `fromDetail`: kembali ke detail tagihan, bukan ke daftar. */
  | { form: "shares" | "edit"; id: number; fromDetail: boolean };

const canCollect = (bill: AdminBill) =>
  bill.status === "open" && bill.shares.length > 0;

export function BillManager({
  initialBills,
  matches,
  teams,
  players,
  seasonName,
  today,
}: {
  initialBills: AdminBill[];
  matches: Match[];
  teams: Team[];
  players: Player[];
  seasonName: string;
  /** YYYY-MM-DD, WIB. */
  today: string;
}) {
  const {
    data: bills,
    setData: setBills,
    refresh,
  } = useServerData(initialBills);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [message, setMessage] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const editedBill =
    editing && "id" in editing
      ? bills.find(({ id }) => id === editing.id)
      : undefined;
  const groups = groupBillsForAdmin(bills);
  const active = groups.find(({ key }) => key === "active")?.bills ?? [];
  const uncollected = active.reduce((sum, bill) => sum + amountDue(bill), 0);

  function open(target: Editing) {
    setMessage("");
    setEditing(target);
  }

  /** Kembali ke tombol asal, supaya admin tidak kehilangan posisi di daftar. */
  function cancel() {
    const origin = editing;
    setMessage("");
    if (origin && "fromDetail" in origin && origin.fromDetail) {
      setEditing({ form: "detail", id: origin.id });
      return;
    }
    flushSync(() => setEditing(null));
    const button =
      origin && "id" in origin
        ? document.getElementById(`${origin.form}-${origin.id}`)
        : null;
    if (button) {
      button.focus({ preventScroll: true });
      button.scrollIntoView({ block: "center" });
    } else headingRef.current?.focus();
  }

  function finish(text: string) {
    setMessage(text);
    if (editing && "fromDetail" in editing && editing.fromDetail) {
      setEditing({ form: "detail", id: editing.id });
      return;
    }
    setEditing(null);
    headingRef.current?.focus();
  }

  /** Menyimpan lewat API, lalu memakai tagihan yang dibalas server. */
  async function send(
    method: "POST" | "PUT" | "PATCH",
    path: string,
    body: object,
    onSaved: (bill: AdminBill) => void,
  ): Promise<SaveResult> {
    const result = await sendAdmin<{ bill: AdminBill }>(method, path, body);
    if (!result.ok) return result.failure;
    const { bill } = result.data;
    setBills((current) =>
      current.some(({ id }) => id === bill.id)
        ? current.map((item) => (item.id === bill.id ? bill : item))
        : [...current, bill],
    );
    refresh();
    onSaved(bill);
    return null;
  }

  const add = (values: BillFormValues) =>
    send("POST", "patungan", values, ({ id, title }) => {
      // Tagihan tanpa peserta belum berguna, jadi langsung lanjut memilihnya.
      setEditing({ form: "shares", id, fromDetail: false });
      setMessage(`${title} dibuat. Sekarang pilih pesertanya.`);
    });

  const edit = ({ id }: AdminBill, values: BillFormValues) =>
    send("PUT", `patungan/${id}`, values, (bill) => {
      const assigned = summarizeShares(bill.shares).total;
      if (bill.shares.length > 0 && assigned !== bill.totalAmount) {
        setEditing({ form: "shares", id, fromDetail: true });
        setMessage(
          "Tagihan diperbarui. Nominal peserta belum pas dengan total, jadi sesuaikan di bawah.",
        );
        return;
      }
      finish(`${bill.title} diperbarui.`);
    });

  const changeStatus = ({ id }: AdminBill, status: AdminBill["status"]) =>
    send("PUT", `patungan/${id}/status`, { status }, ({ title }) =>
      setMessage(
        `${title} ${{ open: "dibuka lagi", closed: "ditutup", cancelled: "dibatalkan" }[status]}.`,
      ),
    );

  const changeShare = (
    { id }: AdminBill,
    share: BillShare,
    payment: SharePayment,
  ) =>
    send("PATCH", `patungan/${id}/peserta/${share.id}`, payment, ({ shares }) =>
      setMessage(
        payment.status === "unpaid"
          ? `${share.name} kembali belum bayar.`
          : shares.every(({ status }) => status === "paid")
            ? `${share.name} lunas. Semua peserta sudah bayar.`
            : `${share.name} lunas.`,
      ),
    );

  const saveShares = ({ id }: AdminBill, shares: ShareDraft) =>
    send("PUT", `patungan/${id}/peserta`, { shares }, ({ title }) =>
      finish(`Peserta ${title} disimpan.`),
    );

  return (
    <>
      <ManagerHeader
        ref={headingRef}
        title="Kelola patungan"
        addLabel="Buat tagihan"
        onAdd={editing === null ? () => open({ form: "new" }) : null}
        message={message}
      >
        <p className="mt-2 text-lg text-muted">{seasonName}</p>
      </ManagerHeader>

      {editedBill && editing?.form === "detail" ? (
        <BillDetail
          bill={editedBill}
          onChangeShare={(share, payment) =>
            changeShare(editedBill, share, payment)
          }
          onEdit={() =>
            open({ form: "edit", id: editedBill.id, fromDetail: true })
          }
          onEditShares={() =>
            open({ form: "shares", id: editedBill.id, fromDetail: true })
          }
          onChangeStatus={(status) => changeStatus(editedBill, status)}
          onClose={cancel}
        />
      ) : editedBill && editing?.form === "shares" ? (
        <SharePicker
          key={editedBill.id}
          bill={editedBill}
          participants={listParticipants(editedBill, teams, players)}
          onSave={(draft) => saveShares(editedBill, draft)}
          onCancel={cancel}
        />
      ) : editing !== null ? (
        <BillForm
          bill={editedBill ?? null}
          matches={matches}
          onSave={editedBill ? (values) => edit(editedBill, values) : add}
          onCancel={cancel}
        />
      ) : groups.length > 0 ? (
        <div className="space-y-12">
          {active.length > 0 ? (
            <p className="bg-navy px-5 py-4 text-ondark">
              Belum terkumpul{" "}
              <strong className="block font-display text-4xl leading-tight font-bold text-white tabular-nums sm:text-5xl">
                {formatRupiah(uncollected)}
              </strong>
              dari {active.length} tagihan yang masih ditagih
            </p>
          ) : null}
          {groups.map((group) => (
            <section key={group.key} aria-labelledby={`grup-${group.key}`}>
              <h2
                id={`grup-${group.key}`}
                className="border-b-2 border-navy pb-2 font-display text-3xl leading-none font-bold text-navy sm:text-4xl"
              >
                {group.label}{" "}
                <span className="text-xl font-semibold text-muted">
                  {group.bills.length} tagihan
                </span>
              </h2>
              <ul>
                {group.bills.map((bill) => (
                  <AdminBillRow
                    key={bill.id}
                    bill={bill}
                    match={
                      matches.find(({ id }) => id === bill.matchId) ?? null
                    }
                    today={today}
                    actions={
                      <>
                        <button
                          id={`detail-${bill.id}`}
                          type="button"
                          onClick={() => open({ form: "detail", id: bill.id })}
                          aria-label={`${canCollect(bill) ? "Catat pembayaran" : "Lihat detail"} ${bill.title}`}
                          className={
                            group.key === "active" && canCollect(bill)
                              ? primaryButton
                              : secondaryButton
                          }
                        >
                          {canCollect(bill)
                            ? "Catat pembayaran"
                            : "Lihat detail"}
                        </button>
                        {bill.status === "open" ? (
                          <button
                            id={`shares-${bill.id}`}
                            type="button"
                            onClick={() =>
                              open({
                                form: "shares",
                                id: bill.id,
                                fromDetail: false,
                              })
                            }
                            aria-label={`Atur peserta ${bill.title}`}
                            className={
                              bill.shares.length === 0
                                ? primaryButton
                                : secondaryButton
                            }
                          >
                            Atur peserta
                          </button>
                        ) : null}
                      </>
                    }
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="border-y border-line py-6">
          <p className="font-semibold">Belum ada tagihan di musim ini.</p>
          <p className="mt-1 text-muted">
            Pilih Buat tagihan untuk biaya lapangan atau iuran musim.
          </p>
        </div>
      )}
    </>
  );
}
