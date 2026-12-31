import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { saveResultWithGoals } from "@/lib/db/mutations/match-goals";
import { setSquadLimit, transferPlayer } from "@/lib/db/mutations/transfers";
import { queryPlayerStats, querySquads } from "@/lib/db/queries/players";
import {
  queryActiveSeasonRules,
  queryTransfers,
  queryTransferWindow,
} from "@/lib/db/queries/transfers";
import {
  addMatch,
  addPlayer,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";
import { rosterAt, teamAt } from "@/lib/transfers";

let db: TestDb;
let seasonId: number;
let t: Record<string, number>;
let p: Record<string, number>;

// Series 1 Minggu 6 Des (06.00 dan 06.20 WIB), series 2 Minggu 13 Des.
const S1_A = "2026-12-06T06:00:00+07:00";
const S1_B = "2026-12-06T06:20:00+07:00";
const S2 = "2026-12-13T06:00:00+07:00";

beforeEach(async () => {
  db = await createTestDb();
  seasonId = await addSeason(db);
  t = await addTeams(db, ["Merah", "Putih", "Hijau"]);
  p = {
    andi: await addPlayer(db, t.Merah, "Andi"),
    budi: await addPlayer(db, t.Merah, "Budi"),
    caca: await addPlayer(db, t.Putih, "Caca"),
    dodi: await addPlayer(db, t.Putih, "Dodi", { isActive: false }),
  };
});

const teamOf = async (id: number) =>
  (await querySquads(db)).find((player) => player.id === id)?.teamId;

describe("queryTransferWindow", () => {
  beforeEach(async () => {
    await addMatch(db, seasonId, t.Merah, t.Putih, [1, 0], "finished", S1_A);
    await addMatch(db, seasonId, t.Putih, t.Hijau, null, "scheduled", S1_B);
    await addMatch(db, seasonId, t.Merah, t.Hijau, null, "scheduled", S2);
  });

  it("terbuka sebelum series dimulai, dan menyebut kapan ditutup", async () => {
    expect(
      await queryTransferWindow(db, new Date("2026-12-05T20:00:00+07:00")),
    ).toEqual({ open: true, closesAt: new Date(S1_A).toISOString() });
  });

  it("ditutup selama series berjalan, meski laga berikutnya belum mulai", async () => {
    const window = await queryTransferWindow(
      db,
      new Date("2026-12-06T06:15:00+07:00"),
    );
    expect(window.open).toBe(false);
  });

  it("ditutup bila laga series yang sudah lewat belum diisi hasilnya", async () => {
    const window = await queryTransferWindow(
      db,
      new Date("2026-12-08T12:00:00+07:00"),
    );
    expect(window.open).toBe(false);
  });

  it("terbuka lagi setelah semua laga series selesai atau dibatalkan", async () => {
    await db.execute(
      sql`update matches set status = 'cancelled' where status = 'scheduled'
          and match_date < '2026-12-07'`,
    );
    expect(
      await queryTransferWindow(db, new Date("2026-12-08T12:00:00+07:00")),
    ).toEqual({ open: true, closesAt: new Date(S2).toISOString() });
  });
});

describe("transferPlayer", () => {
  it("memindahkan pemain dan mencatat riwayatnya", async () => {
    const outcome = await transferPlayer(
      db,
      { playerId: p.andi, toTeamId: t.Putih },
      null,
    );
    expect(outcome).toMatchObject({ ok: true });
    expect(await teamOf(p.andi)).toBe(t.Putih);
    const [transfer] = await queryTransfers(db, seasonId);
    expect(transfer).toMatchObject({
      playerName: "Andi",
      fromTeam: { id: t.Merah },
      toTeam: { id: t.Putih },
    });
  });

  it("menolak saat bursa ditutup, tim sama, atau pemain dan tim tidak ada", async () => {
    await addMatch(db, seasonId, t.Merah, t.Putih, null, "live", S1_A);
    const during = new Date("2026-12-06T06:10:00+07:00");
    expect(
      await transferPlayer(
        db,
        { playerId: p.andi, toTeamId: t.Putih },
        null,
        during,
      ),
    ).toEqual({ ok: false, reason: "window_closed" });
    expect(
      await transferPlayer(
        db,
        { playerId: p.andi, toTeamId: t.Merah },
        null,
        during,
      ),
    ).toEqual({ ok: false, reason: "same_team" });
    expect(
      await transferPlayer(db, { playerId: 999, toTeamId: t.Putih }, null),
    ).toEqual({ ok: false, reason: "player_not_found" });
    expect(
      await transferPlayer(db, { playerId: p.andi, toTeamId: 999 }, null),
    ).toEqual({ ok: false, reason: "team_not_found" });
    expect(await teamOf(p.andi)).toBe(t.Merah);
  });

  it("menghormati batas pemain aktif tim tujuan", async () => {
    expect(await setSquadLimit(db, 1)).toBe(true);
    expect(await queryActiveSeasonRules(db)).toMatchObject({ squadLimit: 1 });
    // Putih: Caca aktif, Dodi nonaktif, jadi sudah penuh.
    expect(
      await transferPlayer(db, { playerId: p.andi, toTeamId: t.Putih }, null),
    ).toEqual({ ok: false, reason: "squad_full", limit: 1 });
    // Hijau masih kosong.
    expect(
      await transferPlayer(db, { playerId: p.andi, toTeamId: t.Hijau }, null),
    ).toMatchObject({ ok: true });
    // Pemain nonaktif tidak menambah isi tim, jadi boleh masuk tim penuh.
    expect(
      await transferPlayer(db, { playerId: p.dodi, toTeamId: t.Hijau }, null),
    ).toMatchObject({ ok: true });
    await setSquadLimit(db, null);
    expect(
      await transferPlayer(db, { playerId: p.budi, toTeamId: t.Putih }, null),
    ).toMatchObject({ ok: true });
  });
});

describe("koreksi skor laga lama setelah pindah tim", () => {
  it("menerima pemain sesuai timnya pada tanggal laga", async () => {
    const old = await addMatch(
      db,
      seasonId,
      t.Merah,
      t.Putih,
      null,
      "scheduled",
      S1_A,
    );
    await transferPlayer(
      db,
      { playerId: p.andi, toTeamId: t.Putih },
      null,
      new Date("2026-12-07T12:00:00+07:00"),
    );
    const result = {
      matchId: old,
      status: "finished" as const,
      homeScore: 1,
      awayScore: 0,
    };
    // Andi masih anggota Merah pada laga itu.
    expect(
      await saveResultWithGoals(db, result, [
        { teamId: t.Merah, scorerId: p.andi, assistId: p.budi },
      ]),
    ).toMatchObject({ ok: true });
    expect(
      await saveResultWithGoals(db, { ...result, homeScore: 0, awayScore: 1 }, [
        { teamId: t.Putih, scorerId: p.andi, assistId: null },
      ]),
    ).toEqual({ ok: false, reason: "invalid_goals" });
  });

  it("tetap menerima gol yang sudah tercatat walau riwayat pindahnya tidak ada", async () => {
    const old = await addMatch(
      db,
      seasonId,
      t.Merah,
      t.Putih,
      null,
      "scheduled",
      S1_A,
    );
    const result = {
      matchId: old,
      status: "finished" as const,
      homeScore: 1,
      awayScore: 0,
    };
    await saveResultWithGoals(db, result, [
      { teamId: t.Merah, scorerId: p.andi, assistId: null },
    ]);
    // Seperti data impor: tim diganti langsung tanpa catatan pindah.
    await db.execute(
      sql`update players set team_id = ${t.Hijau} where id = ${p.andi}`,
    );
    expect(
      await saveResultWithGoals(db, result, [
        { teamId: t.Merah, scorerId: p.andi, assistId: p.budi },
      ]),
    ).toMatchObject({ ok: true });
  });
});

describe("teamAt dan rosterAt", () => {
  const merah = { id: 1, name: "Merah", shortName: "MRH", color: null };
  const transfers = [
    { playerId: 7, fromTeam: merah, at: "2026-12-07T05:00:00.000Z" },
  ];
  const andi = {
    id: 7,
    teamId: 2,
    name: "Andi",
    jerseyNumber: null,
    isActive: true,
  };

  it("menghitung tim pada tanggal laga dari riwayat pindah", () => {
    expect(teamAt(andi, "2026-12-06T00:00:00.000Z", transfers)).toBe(1);
    expect(teamAt(andi, "2026-12-13T00:00:00.000Z", transfers)).toBe(2);
  });

  it("menyertakan pemain yang sudah tercatat di laga itu", () => {
    const goals = [
      {
        matchId: 1,
        teamId: 3,
        scorer: { id: 7, name: "Andi" },
        assist: null,
        isOwnGoal: false,
      },
    ];
    expect(
      rosterAt([andi], transfers, goals, 3, "2026-12-13T00:00:00.000Z"),
    ).toEqual([andi]);
    expect(
      rosterAt([andi], transfers, [], 3, "2026-12-13T00:00:00.000Z"),
    ).toEqual([]);
    // Gol bunuh diri untuk tim 3 tidak menjadikan pencetaknya pemain tim 3.
    const ownGoals = goals.map((goal) => ({ ...goal, isOwnGoal: true }));
    expect(
      rosterAt([andi], transfers, ownGoals, 3, "2026-12-13T00:00:00.000Z"),
    ).toEqual([]);
  });
});

describe("statistik pemain yang pindah tim", () => {
  it("menjumlahkan semua tim dan merinci per tim", async () => {
    const m1 = await addMatch(
      db,
      seasonId,
      t.Merah,
      t.Putih,
      null,
      "scheduled",
      S1_A,
    );
    await saveResultWithGoals(
      db,
      { matchId: m1, status: "finished", homeScore: 1, awayScore: 0 },
      [{ teamId: t.Merah, scorerId: p.andi, assistId: p.budi }],
    );
    await transferPlayer(
      db,
      { playerId: p.andi, toTeamId: t.Putih },
      null,
      new Date("2026-12-07T12:00:00+07:00"),
    );
    const m2 = await addMatch(
      db,
      seasonId,
      t.Putih,
      t.Hijau,
      null,
      "scheduled",
      S2,
    );
    await saveResultWithGoals(
      db,
      { matchId: m2, status: "finished", homeScore: 2, awayScore: 0 },
      [
        { teamId: t.Putih, scorerId: p.andi, assistId: null },
        { teamId: t.Putih, scorerId: p.caca, assistId: p.andi },
      ],
    );
    const andi = (await queryPlayerStats(db, seasonId)).find(
      (stat) => stat.name === "Andi",
    );
    expect(andi).toMatchObject({ goals: 2, assists: 1, team: { id: t.Putih } });
    expect(
      andi?.byTeam.map(({ team, goals, assists }) => [team.id, goals, assists]),
    ).toEqual([
      [t.Putih, 1, 1],
      [t.Merah, 1, 0],
    ]);
  });
});
