import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import {
  queryFeaturedMatch,
  queryMatchById,
  queryMatchContext,
  queryMeetings,
  queryRecentResults,
  queryUpcomingMatches,
} from "@/lib/db/queries/matches";
import {
  addMatch,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";

let db: TestDb;
let seasonId: number;
let t: Record<string, number>;

beforeEach(async () => {
  db = await createTestDb();
  seasonId = await addSeason(db);
  t = await addTeams(db, ["Merah", "Putih", "Hijau", "Kuning"]);
});

describe("queryUpcomingMatches", () => {
  it("hanya laga live dan terjadwal, urut dari yang paling dekat", async () => {
    await addMatch(db, seasonId, t.Merah, t.Putih, [2, 1], "finished", "2026-12-05T19:00:00+07:00");
    await addMatch(db, seasonId, t.Hijau, t.Kuning, null, "cancelled", "2026-12-12T19:00:00+07:00");
    const later = await addMatch(db, seasonId, t.Putih, t.Hijau, null, "scheduled", "2026-12-26T19:00:00+07:00");
    const live = await addMatch(db, seasonId, t.Merah, t.Kuning, [1, 0], "live", "2026-12-12T20:00:00+07:00");
    const next = await addMatch(db, seasonId, t.Kuning, t.Putih, null, "scheduled", "2026-12-19T19:00:00+07:00");

    const rows = await queryUpcomingMatches(db, { seasonId, limit: 10 });
    expect(rows.map((row) => row.id)).toEqual([live, next, later]);
    expect(rows[0]).toMatchObject({
      status: "live",
      homeScore: 1,
      awayScore: 0,
      homeTeam: { id: t.Merah, name: "Merah", shortName: "Merah" },
      awayTeam: { id: t.Kuning, name: "Kuning" },
      matchDate: "2026-12-12T13:00:00.000Z",
    });
  });

  it("menyaring per tim (kandang maupun tandang) dan membatasi jumlah", async () => {
    await addMatch(db, seasonId, t.Merah, t.Putih, null, "scheduled", "2026-12-19T19:00:00+07:00");
    await addMatch(db, seasonId, t.Hijau, t.Merah, null, "scheduled", "2026-12-20T19:00:00+07:00");
    await addMatch(db, seasonId, t.Hijau, t.Kuning, null, "scheduled", "2026-12-21T19:00:00+07:00");
    await addMatch(db, seasonId, t.Putih, t.Merah, null, "scheduled", "2026-12-22T19:00:00+07:00");

    const merah = await queryUpcomingMatches(db, { seasonId, teamId: t.Merah, limit: 10 });
    expect(merah).toHaveLength(3);
    expect(merah.every((m) => m.homeTeam.id === t.Merah || m.awayTeam.id === t.Merah)).toBe(true);

    const firstTwo = await queryUpcomingMatches(db, { seasonId, limit: 2 });
    expect(firstTwo.map((m) => m.homeTeam.name)).toEqual(["Merah", "Hijau"]);
  });

  it("tidak mengambil laga dari musim lain", async () => {
    const other = await addSeason(db, "Liga 2027", "draft");
    await addMatch(db, other, t.Merah, t.Putih, null);
    expect(await queryUpcomingMatches(db, { seasonId, limit: 10 })).toEqual([]);
  });
});

describe("queryFeaturedMatch", () => {
  const now = new Date("2026-12-19T20:00:00+07:00");
  const featured = () => queryFeaturedMatch(db, { seasonId, now });

  it("null bila tidak ada laga live atau terjadwal", async () => {
    await addMatch(db, seasonId, t.Merah, t.Putih, [2, 1], "finished", "2026-12-12T19:00:00+07:00");
    expect(await featured()).toBeNull();
  });

  it("mendahulukan laga live walau ada laga terjadwal yang lebih awal", async () => {
    await addMatch(db, seasonId, t.Hijau, t.Kuning, null, "scheduled", "2026-12-19T19:30:00+07:00");
    const live = await addMatch(db, seasonId, t.Merah, t.Putih, [0, 0], "live", "2026-12-19T20:00:00+07:00");
    expect((await featured())?.id).toBe(live);
  });

  it("tanpa laga live, memilih laga terjadwal terdekat", async () => {
    await addMatch(db, seasonId, t.Merah, t.Putih, null, "scheduled", "2026-12-26T19:00:00+07:00");
    const next = await addMatch(db, seasonId, t.Hijau, t.Kuning, null, "scheduled", "2026-12-20T19:00:00+07:00");
    expect((await featured())?.id).toBe(next);
  });

  it("melewati laga terjadwal yang sudah lewat lebih dari 3 jam", async () => {
    // Pekan lalu, skornya belum diisi admin.
    await addMatch(db, seasonId, t.Merah, t.Putih, null, "scheduled", "2026-12-12T19:00:00+07:00");
    // Mulai 2 jam lalu, mungkin masih dimainkan tapi belum ditandai live.
    const ongoing = await addMatch(db, seasonId, t.Hijau, t.Kuning, null, "scheduled", "2026-12-19T18:00:00+07:00");
    expect((await featured())?.id).toBe(ongoing);
  });

  it("tidak memakai laga dari musim lain", async () => {
    const other = await addSeason(db, "Liga 2027", "draft");
    await addMatch(db, other, t.Merah, t.Putih, null, "live", "2026-12-19T20:00:00+07:00");
    expect(await featured()).toBeNull();
  });
});

describe("queryRecentResults", () => {
  it("hanya laga selesai, terbaru dulu, bisa disaring per tim", async () => {
    const old = await addMatch(db, seasonId, t.Merah, t.Putih, [1, 0], "finished", "2026-12-05T19:00:00+07:00");
    const recent = await addMatch(db, seasonId, t.Hijau, t.Merah, [2, 2], "finished", "2026-12-12T19:00:00+07:00");
    await addMatch(db, seasonId, t.Hijau, t.Kuning, [3, 1], "finished", "2026-12-12T20:00:00+07:00");
    await addMatch(db, seasonId, t.Merah, t.Kuning, [1, 1], "live", "2026-12-19T19:00:00+07:00");

    const all = await queryRecentResults(db, { seasonId, limit: 10 });
    expect(all).toHaveLength(3);
    expect(all.every((m) => m.status === "finished")).toBe(true);

    const merah = await queryRecentResults(db, { seasonId, teamId: t.Merah, limit: 10 });
    expect(merah.map((m) => m.id)).toEqual([recent, old]);
  });
});

describe("queryMatchById", () => {
  it("mengembalikan laga atau null", async () => {
    const id = await addMatch(db, seasonId, t.Merah, t.Putih, [4, 2]);
    expect(await queryMatchById(db, id)).toMatchObject({ id, homeScore: 4, awayScore: 2 });
    expect(await queryMatchById(db, 9999)).toBeNull();
  });
});

describe("queryUpcomingMatches dengan status", () => {
  it("bisa menampilkan laga yang dibatalkan saja", async () => {
    await addMatch(db, seasonId, t.Merah, t.Putih, null, "scheduled", "2026-12-19T19:00:00+07:00");
    const cancelled = await addMatch(db, seasonId, t.Hijau, t.Kuning, null, "cancelled", "2026-12-20T19:00:00+07:00");
    const rows = await queryUpcomingMatches(db, { seasonId, limit: 10, statuses: ["cancelled"] });
    expect(rows.map((m) => m.id)).toEqual([cancelled]);
  });
});

describe("queryRecentResults dengan laga batal", () => {
  it("ikut menampilkan laga batal yang sudah lewat, bukan yang akan datang", async () => {
    const done = await addMatch(db, seasonId, t.Merah, t.Putih, [1, 0], "finished", "2026-01-05T19:00:00+07:00");
    const pastCancelled = await addMatch(db, seasonId, t.Hijau, t.Kuning, null, "cancelled", "2026-01-12T19:00:00+07:00");
    await addMatch(db, seasonId, t.Hijau, t.Merah, null, "cancelled", "2099-01-01T19:00:00+07:00");

    const plain = await queryRecentResults(db, { seasonId, limit: 10 });
    expect(plain.map((m) => m.id)).toEqual([done]);

    const withCancelled = await queryRecentResults(db, { seasonId, limit: 10, includeCancelled: true });
    expect(withCancelled.map((m) => m.id)).toEqual([pastCancelled, done]);
  });
});

describe("queryMatchContext dan queryMeetings", () => {
  it("musim, catatan, dan pertemuan lain kedua tim di musim yang sama", async () => {
    const first = await addMatch(db, seasonId, t.Merah, t.Putih, [2, 1], "finished", "2026-12-05T19:00:00+07:00");
    const current = await addMatch(db, seasonId, t.Putih, t.Merah, null, "scheduled", "2026-12-12T19:00:00+07:00");
    const later = await addMatch(db, seasonId, t.Merah, t.Putih, null, "scheduled", "2026-12-19T19:00:00+07:00");
    await addMatch(db, seasonId, t.Merah, t.Hijau, null, "scheduled", "2026-12-12T20:00:00+07:00");
    const otherSeason = await addSeason(db, "Musim lain");
    await addMatch(db, otherSeason, t.Merah, t.Putih, [0, 0], "finished", "2026-11-01T19:00:00+07:00");
    await db.execute(sql`update matches set notes = '  Belum dikonfirmasi.  ' where id = ${current}`);

    expect(await queryMatchContext(db, current)).toEqual({
      seasonId,
      seasonName: expect.any(String),
      notes: "Belum dikonfirmasi.",
    });
    expect(await queryMatchContext(db, 9999)).toBeNull();

    const meetings = await queryMeetings(db, {
      seasonId,
      teamIds: [t.Putih, t.Merah],
      excludeId: current,
      limit: 10,
    });
    expect(meetings.map((m) => m.id)).toEqual([first, later]);
  });
});
