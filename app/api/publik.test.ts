import type { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

import {
  addMatch,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";
import type { Match, StandingRow } from "@/lib/types";

const state = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));

const routes = {
  jadwal: (await import("@/app/api/jadwal/route")).GET,
  hasil: (await import("@/app/api/hasil/route")).GET,
  klasemen: (await import("@/app/api/klasemen/route")).GET,
};

async function get(name: keyof typeof routes, query = "") {
  const request = {
    nextUrl: new URL(`http://localhost/api/${name}${query}`),
  } as unknown as NextRequest;
  const response = await routes[name](request);
  return { status: response.status, body: await response.json() };
}
const ids = (body: { matches: Match[] }) => body.matches.map(({ id }) => id);

let db: TestDb;

beforeEach(async () => {
  db = await createTestDb();
  state.db = db;
});

it("jadwal, hasil, dan klasemen musim aktif, tanpa data internal", async () => {
  const seasonId = await addSeason(db);
  const old = await addSeason(db, "Liga Lama", "finished");
  const t = await addTeams(db, ["A", "B", "C"]);
  const upcoming = await addMatch(db, seasonId, t.A, t.B, null);
  const other = await addMatch(db, seasonId, t.B, t.C, null);
  const cancelled = await addMatch(db, seasonId, t.A, t.C, null, "cancelled");
  const finished = await addMatch(db, seasonId, t.C, t.A, [2, 0]);
  const oldResult = await addMatch(db, old, t.A, t.B, [1, 0]);

  const { body: schedule } = await get("jadwal");
  expect(ids(schedule)).toEqual([upcoming, other]);
  expect(schedule.matches[0]).not.toHaveProperty("notes");
  expect(schedule.matches[0]).not.toHaveProperty("createdBy");
  expect(ids((await get("jadwal", `?tim=${t.A}`)).body)).toEqual([upcoming]);
  expect(ids((await get("jadwal", "?status=batal")).body)).toEqual([cancelled]);
  expect(ids((await get("jadwal", "?batas=1")).body)).toEqual([upcoming]);

  expect(ids((await get("hasil")).body)).toEqual([finished]);
  expect(ids((await get("hasil", `?musim=${old}`)).body)).toEqual([oldResult]);

  const { body: table } = await get("klasemen");
  expect(
    table.standings.map((row: StandingRow) => [row.team.name, row.points]),
  ).toEqual([
    ["C", 3],
    ["B", 0],
    ["A", 0],
  ]);
});

it.each(["jadwal", "hasil", "klasemen"] as const)(
  "%s menolak parameter salah dan musim yang tidak ada",
  async (name) => {
    expect((await get(name)).status).toBe(404);
    await addSeason(db);
    expect((await get(name)).status).toBe(200);
    expect((await get(name, "?musim=abc")).status).toBe(400);
    expect((await get(name, "?musim=999")).status).toBe(404);
    if (name === "klasemen") return;
    expect((await get(name, "?tim=0")).status).toBe(400);
    expect((await get(name, "?batas=51")).status).toBe(400);
  },
);
