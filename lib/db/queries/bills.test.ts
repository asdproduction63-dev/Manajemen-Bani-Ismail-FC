import { beforeEach, describe, expect, it } from "vitest";

import { queryBills } from "@/lib/db/queries/bills";
import { billShares, bills, players } from "@/lib/db/schema";
import {
  addAdmin,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";

let db: TestDb;
let seasonId: number;
let t: Record<string, number>;

const addBill = async (patch: Partial<typeof bills.$inferInsert> = {}) => {
  const [row] = await db
    .insert(bills)
    .values({
      seasonId,
      title: "Lapangan",
      totalAmount: 200_000,
      splitMethod: "per_team",
      ...patch,
    })
    .returning({ id: bills.id });
  return row.id;
};

beforeEach(async () => {
  db = await createTestDb();
  seasonId = await addSeason(db);
  t = await addTeams(db, ["Putih", "Biru"]);
});

describe("queryBills", () => {
  it("mengembalikan tagihan dengan peserta urut nama", async () => {
    await addAdmin(db, "admin-rahasia");
    const billId = await addBill({ dueDate: "2026-12-20" });
    await db.insert(billShares).values([
      { billId, teamId: t.Putih, amount: 100_000 },
      {
        billId,
        teamId: t.Biru,
        amount: 100_000,
        status: "paid",
        paidAt: new Date("2026-12-10T10:00:00+07:00"),
        confirmedBy: "admin-rahasia",
        notes: " Transfer ",
      },
    ]);

    const result = await queryBills(db, seasonId);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: billId,
      dueDate: "2026-12-20",
      matchId: null,
    });
    expect(result[0].shares.map(({ name, status }) => [name, status])).toEqual([
      ["Biru", "paid"],
      ["Putih", "unpaid"],
    ]);
    expect(result[0].shares[0]).toMatchObject({
      paidAt: "2026-12-10T03:00:00.000Z",
      notes: "Transfer",
    });
    expect(JSON.stringify(result)).not.toContain("admin-rahasia");
  });

  it("memakai nama pemain untuk tagihan per pemain", async () => {
    const billId = await addBill({ splitMethod: "per_player" });
    const [player] = await db
      .insert(players)
      .values({ teamId: t.Biru, name: "Pemain Satu" })
      .returning({ id: players.id });
    await db
      .insert(billShares)
      .values({ billId, playerId: player.id, amount: 25_000 });

    const [bill] = await queryBills(db, seasonId);
    expect(bill.shares[0]).toMatchObject({ name: "Pemain Satu", team: null });
  });

  it("tanpa tagihan batal dan musim lain, tenggat terdekat dulu", async () => {
    const other = await addSeason(db, "Liga 2025", "finished");
    await addBill({ status: "cancelled" });
    await addBill({ seasonId: other });
    const noDate = await addBill();
    const later = await addBill({ dueDate: "2026-12-30" });
    const sooner = await addBill({ dueDate: "2026-12-20", status: "closed" });

    expect((await queryBills(db, seasonId)).map(({ id }) => id)).toEqual([
      sooner,
      later,
      noDate,
    ]);
  });
});
