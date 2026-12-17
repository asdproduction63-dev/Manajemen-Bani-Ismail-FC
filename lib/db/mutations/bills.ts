import { and, eq, notInArray, sql, type SQL } from "drizzle-orm";

import {
  listParticipants,
  paidShares,
  parseShares,
  type ShareDraft,
} from "@/lib/bill-shares";
import { parseBillForm, type BillFormErrors, type BillFormValues } from "@/lib/bill-form";
import { NEXT_BILL_STATUS } from "@/lib/bills";
import { queryAdminBill } from "@/lib/db/queries/bills";
import type { Database, Executor } from "@/lib/db/queries/executor";
import { queryActivePlayers } from "@/lib/db/queries/players";
import { queryTeams } from "@/lib/db/queries/teams";
import { bills, billShares, matches } from "@/lib/db/schema";
import type { AdminBill } from "@/lib/types";

/**
 * Membaca tagihan sambil menguncinya sampai transaksi selesai, supaya peserta,
 * pembayaran, dan status yang disimpan bersamaan tidak saling menimpa.
 */
async function lockBill(tx: Executor, id: number): Promise<AdminBill | null> {
  await tx.execute(
    sql`select ${bills.id} from ${bills} where ${eq(bills.id, id)} for update`,
  );
  return queryAdminBill(tx, id);
}

const touch = (tx: Executor, id: number) =>
  tx.execute(sql`update ${bills} set updated_at = now() where ${eq(bills.id, id)}`);

export type SaveSharesOutcome =
  | { ok: true; bill: AdminBill }
  | { ok: false; reason: "not_found" | "locked" }
  | { ok: false; reason: "invalid"; errors: Record<string, string> };

/**
 * Mengganti peserta dan nominalnya. Kunci `draft` berbentuk `tim-<id>` atau
 * `pemain-<id>`. Peserta yang sudah bayar wajib tetap ada dan nominalnya tidak
 * berubah; id dan catatan peserta lama dipertahankan.
 */
export function saveShares(
  db: Database,
  billId: number,
  draft: ShareDraft,
): Promise<SaveSharesOutcome> {
  return db.transaction(async (tx) => {
    const bill = await lockBill(tx, billId);
    if (!bill) return { ok: false, reason: "not_found" };
    if (bill.status !== "open") return { ok: false, reason: "locked" };

    const participants = listParticipants(
      bill,
      await queryTeams(tx),
      await queryActivePlayers(tx),
    );
    const errors: Record<string, string> = {};
    const known = new Set(participants.map(({ key }) => key));
    for (const key of Object.keys(draft)) {
      if (!known.has(key)) errors[key] = "Peserta ini tidak bisa dipilih.";
    }
    for (const [key, { name }] of paidShares(bill)) {
      if (!Object.hasOwn(draft, key))
        errors[key] = `${name} sudah bayar, jadi tidak bisa dikeluarkan.`;
    }
    if (Object.keys(errors).length > 0)
      return { ok: false, reason: "invalid", errors };

    const result = parseShares(bill, participants, draft);
    if (!result.ok)
      return { ok: false, reason: "invalid", errors: result.errors };

    const kept = result.data.filter(({ id }) => id > 0);
    await tx.execute(sql`
      delete from ${billShares}
      where ${and(
        eq(billShares.billId, billId),
        kept.length > 0
          ? notInArray(
              billShares.id,
              kept.map(({ id }) => id),
            )
          : undefined,
      )}
    `);
    for (const share of result.data) {
      if (share.status === "paid") continue;
      await tx.execute(
        share.id > 0
          ? sql`update ${billShares} set amount = ${share.amount} where ${eq(billShares.id, share.id)}`
          : sql`insert into ${billShares} (bill_id, team_id, player_id, amount)
              values (${billId}, ${share.team?.id ?? null}, ${share.playerId}, ${share.amount})`,
      );
    }
    await touch(tx, billId);
    return { ok: true, bill: (await queryAdminBill(tx, billId))! };
  });
}

export type PaymentInput =
  /** `notes` undefined: catatan lama dibiarkan. */
  | { status: "paid"; notes?: string | null }
  | { status: "unpaid" };

export type PaymentOutcome =
  | { ok: true; bill: AdminBill }
  | { ok: false; reason: "not_found" | "share_not_found" | "locked" };

/**
 * Menandai peserta lunas atau membatalkannya. Menandai lunas dua kali tidak
 * mengubah waktu dan nama admin yang pertama mengonfirmasi.
 */
export function savePayment(
  db: Database,
  {
    billId,
    shareId,
    adminId,
  }: { billId: number; shareId: number; adminId: string },
  input: PaymentInput,
): Promise<PaymentOutcome> {
  return db.transaction(async (tx) => {
    const bill = await lockBill(tx, billId);
    if (!bill) return { ok: false, reason: "not_found" };
    if (!bill.shares.some(({ id }) => id === shareId))
      return { ok: false, reason: "share_not_found" };
    if (bill.status !== "open") return { ok: false, reason: "locked" };

    const change =
      input.status === "paid"
        ? sql`status = 'paid', paid_at = coalesce(paid_at, now()),
            confirmed_by = coalesce(confirmed_by, ${adminId})${
              input.notes === undefined ? sql`` : sql`, notes = ${input.notes}`
            }`
        : sql`status = 'unpaid', paid_at = null, confirmed_by = null`;
    await tx.execute(
      sql`update ${billShares} set ${change} where ${eq(billShares.id, shareId)}`,
    );
    await touch(tx, billId);
    return { ok: true, bill: (await queryAdminBill(tx, billId))! };
  });
}

/** Laga yang boleh dikaitkan ke tagihan satu musim. */
async function seasonMatchIds(db: Executor, seasonId: SQL | number) {
  const { rows } = await db.execute(
    sql`select ${matches.id} as id from ${matches} where ${matches.seasonId} = ${seasonId}`,
  );
  return (rows as { id: number }[]).map(({ id }) => Number(id));
}

export type CreateBillOutcome =
  | { ok: true; bill: AdminBill }
  | { ok: false; errors: BillFormErrors };

/** Tagihan baru tanpa peserta; pesertanya dipilih lewat `saveShares`. */
export async function createBill(
  db: Executor,
  values: BillFormValues,
  { seasonId, createdBy }: { seasonId: number; createdBy: string },
): Promise<CreateBillOutcome> {
  const result = parseBillForm(values, await seasonMatchIds(db, seasonId));
  if (!result.ok) return result;
  const { data } = result;
  const { rows } = await db.execute(sql`
    insert into ${bills}
      (season_id, match_id, title, description, total_amount, split_method, due_date, created_by)
    values (${seasonId}, ${data.matchId}, ${data.title}, ${data.description},
      ${data.totalAmount}, ${data.splitMethod}, ${data.dueDate}, ${createdBy})
    returning id
  `);
  const id = Number((rows[0] as { id: number }).id);
  return { ok: true, bill: (await queryAdminBill(db, id))! };
}

export type EditBillOutcome =
  | { ok: true; bill: AdminBill }
  | { ok: false; reason: "not_found" | "locked" }
  | { ok: false; reason: "invalid"; errors: BillFormErrors };

/**
 * Mengoreksi isi dan total tagihan. Nominal tiap peserta tidak ikut berubah;
 * admin menyesuaikannya lewat `saveShares`.
 */
export function editBill(
  db: Database,
  id: number,
  values: BillFormValues,
): Promise<EditBillOutcome> {
  return db.transaction(async (tx) => {
    const bill = await lockBill(tx, id);
    if (!bill) return { ok: false, reason: "not_found" };
    if (bill.status !== "open") return { ok: false, reason: "locked" };

    const result = parseBillForm(
      values,
      await seasonMatchIds(
        tx,
        sql`(select ${bills.seasonId} from ${bills} where ${eq(bills.id, id)})`,
      ),
    );
    if (!result.ok)
      return { ok: false, reason: "invalid", errors: result.errors };
    const { data } = result;
    if (bill.shares.length > 0 && data.splitMethod !== bill.splitMethod)
      return {
        ok: false,
        reason: "invalid",
        errors: {
          splitMethod: "Cara membagi tidak bisa diubah setelah ada peserta.",
        },
      };

    await tx.execute(sql`
      update ${bills}
      set title = ${data.title}, description = ${data.description},
          total_amount = ${data.totalAmount}, split_method = ${data.splitMethod},
          due_date = ${data.dueDate}, match_id = ${data.matchId}, updated_at = now()
      where ${eq(bills.id, id)}
    `);
    return { ok: true, bill: (await queryAdminBill(tx, id))! };
  });
}

export type BillStatusOutcome =
  | { ok: true; bill: AdminBill }
  | { ok: false; reason: "not_found" | "not_allowed" };

/** Menutup, membatalkan, atau membuka lagi tagihan. Catatan bayar tetap ada. */
export function changeBillStatus(
  db: Database,
  id: number,
  status: AdminBill["status"],
): Promise<BillStatusOutcome> {
  return db.transaction(async (tx) => {
    const bill = await lockBill(tx, id);
    if (!bill) return { ok: false, reason: "not_found" };
    if (bill.status === status) return { ok: true, bill };
    if (!NEXT_BILL_STATUS[bill.status].includes(status))
      return { ok: false, reason: "not_allowed" };
    await tx.execute(
      sql`update ${bills} set status = ${status}, updated_at = now() where ${eq(bills.id, id)}`,
    );
    return { ok: true, bill: { ...bill, status } };
  });
}
