import type { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { agendaItems, bills, billShares } from "@/lib/db/schema";
import { addMatch, addSeason, addTeams, createTestDb } from "@/lib/db/testing";

const state = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));

const { GET } = await import("@/app/api/agenda/route");
const get = (query = "") =>
  GET({
    nextUrl: new URL(`http://localhost/api/agenda${query}`),
  } as unknown as NextRequest);
const keys = async (query?: string) =>
  (await (await get(query)).json()).entries.map(
    (entry: { kind: string; title: string }) => `${entry.kind}: ${entry.title}`,
  );

beforeEach(async () => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: new Date("2026-12-17T10:00:00+07:00"),
  });
  const db = await createTestDb();
  state.db = db;
  const seasonId = await addSeason(db);
  const t = await addTeams(db, ["Biru", "Putih"]);
  await addMatch(
    db,
    seasonId,
    t.Biru,
    t.Putih,
    null,
    "scheduled",
    "2026-12-20T05:45:00+07:00",
  );
  await addMatch(
    db,
    seasonId,
    t.Putih,
    t.Biru,
    null,
    "scheduled",
    "2026-12-10T05:45:00+07:00",
  );
  const [bill] = await db
    .insert(bills)
    .values({
      seasonId,
      title: "Lapangan",
      totalAmount: 100_000,
      splitMethod: "per_team",
      dueDate: "2026-12-19",
    })
    .returning({ id: bills.id });
  await db
    .insert(billShares)
    .values({ billId: bill.id, teamId: t.Biru, amount: 100_000 });
  await db.insert(agendaItems).values({
    title: "Latihan",
    category: "training",
    startAt: new Date("2026-12-18T19:00:00+07:00"),
  });
});

afterEach(() => {
  vi.useRealTimers();
});

it("menggabungkan tiga sumber urut waktu, tanpa yang sudah lewat", async () => {
  expect(await keys()).toEqual([
    "kegiatan: Latihan",
    "tagihan: Lapangan",
    "pertandingan: Biru lawan Putih",
  ]);
});

it("menyaring per jenis dan menolak jenis asing", async () => {
  expect(await keys("?jenis=tagihan")).toEqual(["tagihan: Lapangan"]);
  expect(await keys("?jenis=kegiatan")).toEqual(["kegiatan: Latihan"]);
  expect((await get("?jenis=asing")).status).toBe(400);
});
