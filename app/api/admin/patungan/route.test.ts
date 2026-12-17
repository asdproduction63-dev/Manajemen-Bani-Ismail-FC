import { beforeEach, expect, it, vi } from "vitest";

import { bills, billShares, players } from "@/lib/db/schema";
import {
  addAdmin,
  addMatch,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";
import type { AdminBill } from "@/lib/types";

const state = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  cacheTag: vi.fn(),
  cacheLife: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));
vi.mock("@/lib/auth/admin", () => ({
  getAdminSession: async () => ({ userId: "admin-1" }),
}));

const { GET, POST } = await import("@/app/api/admin/patungan/route");
const detail = await import("@/app/api/admin/patungan/[id]/route");

const peserta = await import("@/app/api/admin/patungan/[id]/peserta/route");
const payment = await import("@/app/api/admin/patungan/[id]/peserta/[shareId]/route");
const statusRoute = await import("@/app/api/admin/patungan/[id]/status/route");
const publik = await import("@/app/api/patungan/route");
const { revalidateTag } = await import("next/cache");

const send = (method: string, body: unknown) =>
  new Request("http://localhost", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const at = (id: string | number) => ({
  params: Promise.resolve({ id: String(id) }),
});
const read = async (id: string | number) => {
  const response = await detail.GET(new Request("http://localhost"), at(id));
  return { status: response.status, ...(await response.json()) } as {
    status: number;
    bill: AdminBill;
  };
};

let db: TestDb;
let seasonId: number;
let team: Record<string, number>;

async function addBill(patch: Partial<typeof bills.$inferInsert> = {}) {
  const [row] = await db
    .insert(bills)
    .values({
      seasonId,
      title: "Lapangan",
      totalAmount: 150_000,
      splitMethod: "per_team",
      ...patch,
    })
    .returning({ id: bills.id });
  return row.id;
}

beforeEach(async () => {
  vi.mocked(revalidateTag).mockClear();
  db = await createTestDb();
  state.db = db;
  await addAdmin(db);
  seasonId = await addSeason(db);
  team = await addTeams(db, ["A", "B", "C"]);
});

it("daftar dan detail memuat tagihan batal, total, dan peserta tanpa identitas admin", async () => {
  const open = await addBill({ dueDate: "2026-12-30" });
  const cancelled = await addBill({ status: "cancelled" });
  const old = await addSeason(db, "Liga Lama", "finished");
  await addBill({ seasonId: old });
  const [player] = await db
    .insert(players)
    .values({ teamId: team.A, name: "Budi" })
    .returning();
  await db.insert(billShares).values([
    { billId: open, teamId: team.B, amount: 100_000, status: "paid", paidAt: new Date(), confirmedBy: "admin-1" },
    { billId: open, playerId: player.id, amount: 50_000 },
  ]);

  const list = await (await GET()).json();
  expect(list.bills.map(({ id }: AdminBill) => id)).toEqual([open, cancelled]);

  const { status, bill } = await read(open);
  expect(status).toBe(200);
  expect(bill).toEqual(list.bills[0]);
  expect(bill.totalAmount).toBe(150_000);
  expect(bill.shares.map(({ name, status }) => [name, status])).toEqual([
    ["B", "paid"],
    ["Budi", "unpaid"],
  ]);
  expect(JSON.stringify(bill)).not.toContain("admin-1");

  expect((await read(999)).status).toBe(404);
  expect((await read("abc")).status).toBe(404);
});

const saveShares = async (id: string | number, shares: unknown) => {
  const response = await peserta.PUT(send("PUT", { shares }), at(id));
  return { status: response.status, ...(await response.json()) };
};
const amounts = (bill: AdminBill) =>
  Object.fromEntries(bill.shares.map(({ name, amount }) => [name, amount]));

it("menyimpan peserta, lalu mengubahnya tanpa mengganti id dan catatan lama", async () => {
  const id = await addBill();
  const first = await saveShares(id, { [`tim-${team.A}`]: 75_000, [`tim-${team.B}`]: "75.000" });
  expect(first.status).toBe(200);
  expect(amounts(first.bill)).toEqual({ A: 75_000, B: 75_000 });
  expect(revalidateTag).toHaveBeenCalledWith("patungan", { expire: 0 });

  await db.update(billShares).set({ notes: "Titip ke Budi" });
  const second = await saveShares(id, { [`tim-${team.B}`]: 50_000, [`tim-${team.C}`]: 100_000 });
  expect(amounts(second.bill)).toEqual({ B: 50_000, C: 100_000 });
  const old = first.bill.shares.find(({ name }: { name: string }) => name === "B");
  expect(second.bill.shares[0]).toMatchObject({ id: old.id, notes: "Titip ke Budi" });
});

it("peserta yang sudah bayar tidak bisa dikeluarkan atau diubah nominalnya", async () => {
  const id = await addBill();
  await db.insert(billShares).values([
    { billId: id, teamId: team.A, amount: 60_000, status: "paid", paidAt: new Date(), confirmedBy: "admin-1" },
    { billId: id, teamId: team.B, amount: 90_000 },
  ]);

  const removed = await saveShares(id, { [`tim-${team.B}`]: 150_000 });
  expect(removed.status).toBe(422);
  expect(removed.errors[`tim-${team.A}`]).toContain("sudah bayar");

  const changed = await saveShares(id, { [`tim-${team.A}`]: 1, [`tim-${team.C}`]: 90_000 });
  expect(amounts(changed.bill)).toEqual({ A: 60_000, C: 90_000 });
  const rows = await db.select().from(billShares);
  expect(rows.find(({ teamId }) => teamId === team.A)).toMatchObject({ status: "paid", confirmedBy: "admin-1" });
});

it("menolak peserta dan nominal salah tanpa mengubah apa pun", async () => {
  const id = await addBill();
  const [player] = await db.insert(players).values({ teamId: team.A, name: "Budi" }).returning();
  const key = `tim-${team.A}`;

  for (const shares of [{}, { "tim-999": 1000 }, { [`pemain-${player.id}`]: 1000 }, { [key]: 0 }, { [key]: -5 }, { [key]: 1.5 }, { [key]: null }]) {
    expect([shares, (await saveShares(id, shares)).status]).toEqual([shares, 422]);
  }
  expect((await saveShares(id, [1])).status).toBe(400);
  expect((await saveShares(999, { [key]: 1000 })).status).toBe(404);
  expect((await saveShares("abc", { [key]: 1000 })).status).toBe(404);
  const closed = await addBill({ status: "closed" });
  expect((await saveShares(closed, { [key]: 1000 })).status).toBe(409);
  expect(await db.select().from(billShares)).toHaveLength(0);
  expect(revalidateTag).not.toHaveBeenCalled();
});

it("tagihan per pemain menerima pemain aktif saja", async () => {
  const id = await addBill({ splitMethod: "per_player" });
  const [active, inactive] = await db
    .insert(players)
    .values([
      { teamId: team.A, name: "Budi" },
      { teamId: team.A, name: "Candra", isActive: false },
    ])
    .returning();
  expect(amounts((await saveShares(id, { [`pemain-${active.id}`]: 150_000 })).bill)).toEqual({ Budi: 150_000 });
  expect((await saveShares(id, { [`pemain-${inactive.id}`]: 150_000 })).status).toBe(422);
});

const pay = async (id: number, shareId: number | string, body: unknown) => {
  const response = await payment.PATCH(send("PATCH", body), {
    params: Promise.resolve({ id: String(id), shareId: String(shareId) }),
  });
  return { status: response.status, ...(await response.json()) };
};

it("menandai lunas, mengulang dengan aman, lalu membatalkannya", async () => {
  const id = await addBill();
  const [share] = await db.insert(billShares).values({ billId: id, teamId: team.A, amount: 150_000 }).returning();

  const paid = await pay(id, share.id, { status: "paid", notes: " Transfer " });
  expect(paid.status).toBe(200);
  expect(paid.bill.shares[0]).toMatchObject({ status: "paid", notes: "Transfer" });
  expect(revalidateTag).toHaveBeenCalledWith("patungan", { expire: 0 });

  const again = await pay(id, share.id, { status: "paid" });
  expect(again.bill.shares[0]).toEqual(paid.bill.shares[0]);
  const [row] = await db.select().from(billShares);
  expect(row.confirmedBy).toBe("admin-1");

  const undone = await pay(id, share.id, { status: "unpaid" });
  expect(undone.bill.shares[0]).toMatchObject({ status: "unpaid", paidAt: null, notes: "Transfer" });
  expect((await db.select().from(billShares))[0].confirmedBy).toBeNull();
});

it("menolak pembayaran yang salah, peserta tagihan lain, dan tagihan tertutup", async () => {
  const id = await addBill();
  const closed = await addBill({ status: "closed" });
  const [share, locked] = await db
    .insert(billShares)
    .values([
      { billId: id, teamId: team.A, amount: 150_000 },
      { billId: closed, teamId: team.A, amount: 150_000 },
    ])
    .returning();

  expect((await pay(id, share.id, { status: "lunas" })).status).toBe(422);
  expect((await pay(id, share.id, { status: "paid", notes: 5 })).status).toBe(422);
  expect((await pay(id, share.id, { status: "paid", notes: "x".repeat(201) })).status).toBe(422);
  expect((await pay(id, locked.id, { status: "paid" })).status).toBe(404);
  expect((await pay(id, "abc", { status: "paid" })).status).toBe(404);
  expect((await pay(999, share.id, { status: "paid" })).status).toBe(404);
  expect((await pay(closed, locked.id, { status: "paid" })).status).toBe(409);
  const rows = await db.select().from(billShares);
  expect(rows.every(({ status }) => status === "unpaid")).toBe(true);
  expect(revalidateTag).not.toHaveBeenCalled();
});

const form = (patch: object = {}) => ({
  title: "Lapangan",
  totalAmount: 150_000,
  splitMethod: "per_team",
  dueDate: "",
  scope: "season",
  matchId: "",
  description: "",
  ...patch,
});
const edit = async (id: number | string, body: unknown) => {
  const response = await detail.PUT(send("PUT", body), at(id));
  return { status: response.status, ...(await response.json()) };
};
const setStatus = async (id: number | string, status: unknown) => {
  const response = await statusRoute.PUT(send("PUT", { status }), at(id));
  return { status: response.status, ...(await response.json()) };
};

it("membuat tagihan, yang langsung ikut di endpoint publik setelah ada peserta", async () => {
  const created = await POST(send("POST", form({ totalAmount: 200_000 })));
  expect(created.status).toBe(201);
  const { bill } = await created.json();
  expect(bill).toMatchObject({ status: "open", totalAmount: 200_000, shares: [] });
  expect((await db.select().from(bills))[0]).toMatchObject({ seasonId, createdBy: "admin-1" });

  const { shares } = (await saveShares(bill.id, { [`tim-${team.A}`]: 120_000, [`tim-${team.B}`]: 80_000 })).bill;
  await pay(bill.id, shares[0].id, { status: "paid" });
  const readPublic = async () => (await publik.GET()).json();
  expect((await readPublic()).summary).toMatchObject({ collected: 120_000, total: 200_000, paidCount: 1, count: 2, status: "partial" });
  expect(JSON.stringify(await readPublic())).not.toContain("admin-1");

  await setStatus(bill.id, "cancelled");
  expect((await readPublic()).bills).toEqual([]);
  expect((await POST(send("POST", form({ title: "" })))).status).toBe(422);
});

it("mengoreksi total tanpa mengubah nominal dan pembayaran peserta", async () => {
  const id = await addBill();
  const matchId = await addMatch(db, seasonId, team.A, team.B, null);
  await db.insert(billShares).values({ billId: id, teamId: team.A, amount: 150_000, status: "paid", paidAt: new Date() });

  const result = await edit(id, form({ totalAmount: "200.000", dueDate: "2026-12-31", scope: "match", matchId }));
  expect(result.status).toBe(200);
  expect(result.bill).toMatchObject({ totalAmount: 200_000, dueDate: "2026-12-31", matchId });
  expect(result.bill.shares[0]).toMatchObject({ amount: 150_000, status: "paid" });
  expect(revalidateTag).toHaveBeenCalledWith("patungan", { expire: 0 });
});

it("menolak koreksi yang salah", async () => {
  const id = await addBill();
  const old = await addSeason(db, "Liga Lama", "finished");
  const otherMatch = await addMatch(db, old, team.A, team.B, null);
  expect(Object.keys((await edit(id, form({ totalAmount: 0, title: "" }))).errors)).toEqual(["title", "totalAmount"]);
  expect((await edit(id, form({ scope: "match", matchId: otherMatch }))).errors).toHaveProperty("matchId");
  await db.insert(billShares).values({ billId: id, teamId: team.A, amount: 150_000 });
  expect((await edit(id, form({ splitMethod: "per_player" }))).errors).toHaveProperty("splitMethod");
  expect((await edit(999, form())).status).toBe(404);
  expect((await edit(await addBill({ status: "closed" }), form())).status).toBe(409);
  expect(revalidateTag).not.toHaveBeenCalled();
});

it("membatalkan dan membuka lagi tagihan tanpa menghilangkan catatan bayar", async () => {
  const id = await addBill();
  await db.insert(billShares).values({ billId: id, teamId: team.A, amount: 150_000, status: "paid", paidAt: new Date() });

  const cancelled = await setStatus(id, "cancelled");
  expect(cancelled.bill).toMatchObject({ status: "cancelled" });
  expect(cancelled.bill.shares[0].status).toBe("paid");
  expect((await setStatus(id, "closed")).status).toBe(409);
  expect((await setStatus(id, "open")).bill.status).toBe("open");
  expect((await setStatus(id, "lunas")).status).toBe(422);
  expect((await setStatus(id, "toString")).status).toBe(422);
  expect((await setStatus(999, "open")).status).toBe(404);
});
