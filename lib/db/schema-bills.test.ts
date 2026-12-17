import { beforeEach, describe, expect, it } from "vitest";

import { billShares, bills, players } from "@/lib/db/schema";
import {
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";

let db: TestDb;
let billId: number;
let teamId: number;
let playerId: number;
let seasonId: number;

beforeEach(async () => {
  db = await createTestDb();
  seasonId = await addSeason(db);
  teamId = (await addTeams(db, ["Merah"])).Merah;
  [{ id: playerId }] = await db
    .insert(players)
    .values({ teamId, name: "Pemain" })
    .returning({ id: players.id });
  [{ id: billId }] = await db
    .insert(bills)
    .values({
      seasonId,
      title: "Lapangan",
      totalAmount: 150_000,
      splitMethod: "per_team",
    })
    .returning({ id: bills.id });
});

describe("bill_shares", () => {
  const add = (patch: Partial<typeof billShares.$inferInsert>) =>
    db.insert(billShares).values({ billId, amount: 150_000, ...patch });

  it("menerima satu tim atau satu pemain", async () => {
    await add({ teamId });
    await add({ playerId, status: "paid", paidAt: new Date() });
    expect(await db.select().from(billShares)).toHaveLength(2);
  });

  it("menolak tanpa peserta, dua peserta sekaligus, dan peserta ganda", async () => {
    await expect(add({})).rejects.toThrow();
    await expect(add({ teamId, playerId })).rejects.toThrow();
    await add({ teamId });
    await expect(add({ teamId })).rejects.toThrow();
  });

  it("status lunas dan tanggal bayar harus sejalan", async () => {
    await expect(add({ teamId, status: "paid" })).rejects.toThrow();
    await expect(add({ teamId, paidAt: new Date() })).rejects.toThrow();
  });

  it("menolak nominal nol atau negatif", async () => {
    await expect(add({ teamId, amount: 0 })).rejects.toThrow();
    await expect(
      db.insert(bills).values({
        seasonId,
        title: "Kosong",
        totalAmount: -1,
        splitMethod: "per_team",
      }),
    ).rejects.toThrow();
  });
});
