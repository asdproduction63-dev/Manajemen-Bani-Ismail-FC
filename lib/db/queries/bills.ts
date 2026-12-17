import { and, eq, ne, sql, type SQL } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { bills, billShares, players, teams } from "@/lib/db/schema";
import type { AdminBill, Bill, BillShare } from "@/lib/types";

type BillRow = {
  id: number;
  title: string;
  description: string | null;
  split_method: Bill["splitMethod"];
  due_date: string | null;
  status: Bill["status"];
  match_id: number | null;
  total_amount: number;
};

type ShareRow = {
  id: number;
  bill_id: number;
  amount: number;
  status: BillShare["status"];
  paid_at: Date | string | null;
  notes: string | null;
  team_id: number | null;
  team_name: string | null;
  team_short_name: string | null;
  team_color: string | null;
  player_id: number | null;
  player_name: string | null;
};

/** Tagihan satu musim beserta pesertanya. Yang dibatalkan admin tidak ikut. */
export async function queryBills(
  db: Executor,
  seasonId: number,
): Promise<Bill[]> {
  return selectBills(
    db,
    and(eq(bills.seasonId, seasonId), ne(bills.status, "cancelled"))!,
  );
}

/** Semua tagihan satu musim termasuk yang dibatalkan, untuk panel admin. */
export async function queryAllBills(
  db: Executor,
  seasonId: number,
): Promise<AdminBill[]> {
  return selectBills(db, eq(bills.seasonId, seasonId));
}

/** Satu tagihan untuk admin, apa pun statusnya; null bila tidak ada. */
export async function queryAdminBill(
  db: Executor,
  id: number,
): Promise<AdminBill | null> {
  const [bill] = await selectBills(db, eq(bills.id, id));
  return bill ?? null;
}

async function selectBills(db: Executor, where: SQL): Promise<AdminBill[]> {
  const billResult = await db.execute(sql`
    select ${bills.id} as id, ${bills.title} as title, ${bills.description} as description,
      ${bills.splitMethod} as split_method, ${bills.dueDate}::text as due_date,
      ${bills.status} as status, ${bills.matchId} as match_id,
      ${bills.totalAmount} as total_amount
    from ${bills}
    where ${where}
    order by ${bills.dueDate} asc nulls last, ${bills.id} asc
  `);
  const billRows = billResult.rows as BillRow[];
  if (billRows.length === 0) return [];

  // confirmed_by sengaja tidak diambil: identitas admin bukan untuk umum.
  const shareResult = await db.execute(sql`
    select ${billShares.id} as id, ${billShares.billId} as bill_id, ${billShares.amount} as amount,
      ${billShares.status} as status, ${billShares.paidAt} as paid_at, ${billShares.notes} as notes,
      t.id as team_id, t.name as team_name, t.short_name as team_short_name, t.color as team_color,
      p.id as player_id, p.name as player_name
    from ${billShares}
    join ${bills} on ${bills.id} = ${billShares.billId}
    left join ${teams} t on t.id = ${billShares.teamId}
    left join ${players} p on p.id = ${billShares.playerId}
    where ${where}
    order by coalesce(t.name, p.name) asc, ${billShares.id} asc
  `);

  const sharesByBill = new Map<number, BillShare[]>();
  for (const row of shareResult.rows as ShareRow[]) {
    const billId = Number(row.bill_id);
    const list = sharesByBill.get(billId) ?? [];
    list.push(toShare(row));
    sharesByBill.set(billId, list);
  }

  return billRows.map((row) => ({
    id: Number(row.id),
    title: row.title,
    description: row.description?.trim() || null,
    splitMethod: row.split_method,
    dueDate: row.due_date,
    status: row.status,
    matchId: row.match_id === null ? null : Number(row.match_id),
    totalAmount: Number(row.total_amount),
    shares: sharesByBill.get(Number(row.id)) ?? [],
  }));
}

function toShare(row: ShareRow): BillShare {
  const team =
    row.team_id === null
      ? null
      : {
          id: Number(row.team_id),
          name: row.team_name!,
          shortName: row.team_short_name!,
          color: row.team_color,
        };
  return {
    id: Number(row.id),
    // Constraint database menjamin tepat satu dari tim atau pemain terisi.
    name: team?.name ?? row.player_name!,
    team,
    playerId: row.player_id === null ? null : Number(row.player_id),
    amount: Number(row.amount),
    status: row.status,
    paidAt: row.paid_at === null ? null : new Date(row.paid_at).toISOString(),
    notes: row.notes?.trim() || null,
  };
}
