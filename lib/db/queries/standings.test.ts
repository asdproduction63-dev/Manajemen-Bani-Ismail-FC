import { beforeEach, describe, expect, it } from "vitest";

import { mockMatches, mockTeams } from "@/lib/data/mock";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import { queryStandings } from "@/lib/db/queries/standings";
import {
  addMatch,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";
import { calculateStandings } from "@/lib/standings";
import type { Match } from "@/lib/types";

let db: TestDb;

beforeEach(async () => {
  db = await createTestDb();
});

describe("queryStandings", () => {
  it("sama persis dengan perhitungan di aplikasi untuk data contoh", async () => {
    const seasonId = await addSeason(db);
    const ids = await addTeams(db, mockTeams.map((team) => team.name));
    for (const match of mockMatches) {
      await addMatch(
        db,
        seasonId,
        ids[match.homeTeam.name],
        ids[match.awayTeam.name],
        match.status === "finished" ? [match.homeScore!, match.awayScore!] : null,
      );
    }

    const fromDb = await queryStandings(db, seasonId);
    const expected = calculateStandings(mockTeams, mockMatches);

    const strip = (rows: typeof expected) =>
      rows.map(({ team, ...stats }) => ({ name: team.name, ...stats }));
    expect(strip(fromDb)).toEqual(strip(expected));
  });

  it("memecah poin sama dengan selisih gol, lalu gol memasukkan, lalu nama", async () => {
    const seasonId = await addSeason(db);
    const t = await addTeams(db, ["Delta", "Charlie", "Bravo", "Alfa", "Lawan"]);

    // Semua tim menang sekali (3 poin) melawan tim "Lawan".
    await addMatch(db, seasonId, t.Delta, t.Lawan, [5, 0]); // SG +5, GM 5
    await addMatch(db, seasonId, t.Charlie, t.Lawan, [4, 1]); // SG +3, GM 4
    await addMatch(db, seasonId, t.Bravo, t.Lawan, [3, 0]); // SG +3, GM 3
    await addMatch(db, seasonId, t.Alfa, t.Lawan, [3, 0]); // SG +3, GM 3 (kembar dengan Bravo)

    const rows = await queryStandings(db, seasonId);
    expect(rows.map((row) => row.team.name)).toEqual([
      "Delta",
      "Charlie",
      "Alfa",
      "Bravo",
      "Lawan",
    ]);
    expect(rows.map((row) => row.position)).toEqual([1, 2, 3, 4, 5]);
    expect(rows[0]).toMatchObject({ played: 1, won: 1, points: 3, goalDifference: 5 });
    expect(rows[4]).toMatchObject({
      played: 4,
      lost: 4,
      points: 0,
      goalsFor: 1,
      goalsAgainst: 15,
      goalDifference: -14,
    });
  });

  it("sama dengan preview admin untuk musim acak, termasuk yang seri semua angkanya", async () => {
    // Pembangkit sederhana berbenih tetap, supaya kegagalan bisa diulang.
    let seed = 7;
    const random = (max: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return Math.floor((seed / 2147483648) * max);
    };
    const names = ["tim zebra", "Tim Biru", "tim abu", "Tim 10", "Tim 2", "TIM Cokelat"];
    const ids = await addTeams(db, names);
    const teams = names.map((name) => ({ id: ids[name], name, shortName: name, color: null }));

    for (let season = 0; season < 8; season++) {
      const seasonId = await addSeason(db, `Musim ${season}`);
      const matches: Match[] = [];
      // Musim ke-0 tanpa laga: urutan hanya dari nama.
      for (let index = 0; index < season * 2; index++) {
        const home = random(6);
        const away = (home + 1 + random(5)) % 6;
        const score: [number, number] = [random(3), random(3)];
        const status = random(4) === 0 ? "live" : "finished";
        const id = await addMatch(db, seasonId, teams[home].id, teams[away].id, score, status);
        matches.push({
          id,
          homeTeam: teams[home],
          awayTeam: teams[away],
          matchDate: "2026-12-01T12:00:00.000Z",
          venue: null,
          status,
          homeScore: score[0],
          awayScore: score[1],
        });
      }
      expect(await queryStandings(db, seasonId)).toEqual(calculateStandings(teams, matches));
    }
  });

  it("hanya menghitung laga selesai di musim yang diminta", async () => {
    const seasonId = await addSeason(db);
    const other = await addSeason(db, "Liga 2025", "finished");
    const t = await addTeams(db, ["Merah", "Putih", "Hijau"]);

    await addMatch(db, seasonId, t.Merah, t.Putih, [2, 2]);
    await addMatch(db, seasonId, t.Merah, t.Putih, [1, 0], "live");
    await addMatch(db, seasonId, t.Merah, t.Putih, null, "cancelled");
    await addMatch(db, seasonId, t.Merah, t.Putih, null);
    await addMatch(db, other, t.Putih, t.Merah, [9, 0]);

    const rows = await queryStandings(db, seasonId);
    const merah = rows.find((row) => row.team.name === "Merah")!;
    expect(merah).toMatchObject({ played: 1, drawn: 1, points: 1, goalsFor: 2 });

    // Tim yang belum bermain tetap tampil dengan angka nol.
    const hijau = rows.find((row) => row.team.name === "Hijau")!;
    expect(hijau).toMatchObject({ played: 0, points: 0, goalsFor: 0, goalDifference: 0 });
  });
});

describe("findActiveSeason", () => {
  it("memilih musim berstatus active", async () => {
    expect(await findActiveSeason(db)).toBeNull();
    await addSeason(db, "Liga 2025", "finished");
    const id = await addSeason(db, "Liga 2026", "active");
    expect(await findActiveSeason(db)).toEqual({ id, name: "Liga 2026" });
  });
});
