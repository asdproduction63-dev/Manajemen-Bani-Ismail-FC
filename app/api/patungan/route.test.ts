import { beforeEach, expect, it, vi } from "vitest";

import { billShares, bills } from "@/lib/db/schema";
import {
  addMatch,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";

const state = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));

const list = await import("@/app/api/patungan/route");
const detail = await import("@/app/api/patungan/[id]/route");
const getDetail = (id: string) =>
  detail.GET(new Request("http://localhost"), {
    params: Promise.resolve({ id }),
  });

let db: TestDb;
let billId: number;
let matchId: number;

beforeEach(async () => {
  db = await createTestDb();
  state.db = db;
  const seasonId = await addSeason(db);
  const t = await addTeams(db, ["Biru", "Putih"]);
  matchId = await addMatch(db, seasonId, t.Biru, t.Putih, null);
  const rows = await db
    .insert(bills)
    .values([
      { seasonId, matchId, title: "Lapangan", totalAmount: 200_000, splitMethod: "per_team" },
      { seasonId, title: "Lama", totalAmount: 50_000, splitMethod: "per_team", status: "closed" },
    ])
    .returning({ id: bills.id });
  billId = rows[0].id;
  await db.insert(billShares).values([
    {
      billId,
      teamId: t.Biru,
      amount: 100_000,
      status: "paid",
      paidAt: new Date("2026-12-10T03:00:00Z"),
    },
    { billId, teamId: t.Putih, amount: 100_000 },
    { billId: rows[1].id, teamId: t.Putih, amount: 50_000 },
  ]);
});

it("daftar hanya berisi tagihan aktif dengan totalnya", async () => {
  const body = await (await list.GET()).json();
  expect(body.bills.map((bill: { title: string }) => bill.title)).toEqual(["Lapangan"]);
  expect(body.summary).toMatchObject({ collected: 100_000, total: 200_000, percent: 50 });
});

it("detail memuat waktu bayar, ringkasan, dan laga terkait", async () => {
  const body = await (await getDetail(String(billId))).json();
  expect(body.bill.shares).toMatchObject([
    { name: "Biru", status: "paid", paidAt: "2026-12-10T03:00:00.000Z" },
    { name: "Putih", status: "unpaid", paidAt: null },
  ]);
  expect(body.summary.status).toBe("partial");
  expect(body.match.id).toBe(matchId);
});

it("404 untuk tagihan yang tidak ada", async () => {
  expect((await getDetail("999")).status).toBe(404);
  expect((await getDetail("abc")).status).toBe(404);
});
