import { describe, expect, it } from "vitest";

import { queryKeeperStats } from "@/lib/db/queries/players";
import { seriesInfo, seriesLineup } from "@/lib/db/schema";
import {
  addMatch,
  addPlayer,
  addSeason,
  addTeams,
  createTestDb,
} from "@/lib/db/testing";

describe("queryKeeperStats", () => {
  it("menghitung clean sheet dari kiper susunan series di tanggal laga", async () => {
    const db = await createTestDb();
    const seasonId = await addSeason(db);
    const t = await addTeams(db, ["Hijau", "Putih", "Biru"]);
    const haidar = await addPlayer(db, t.Hijau, "Haidar");
    const bobby = await addPlayer(db, t.Putih, "Bobby");
    const bagus = await addPlayer(db, t.Biru, "Bagus");
    const evan = await addPlayer(db, t.Hijau, "Evan");

    const [series] = await db
      .insert(seriesInfo)
      .values({
        playDate: "2026-12-01",
        title: "Series 1",
        startAt: new Date("2026-12-01T05:45:00+07:00"),
      })
      .returning({ id: seriesInfo.id });
    await db.insert(seriesLineup).values([
      {
        seriesId: series.id,
        teamId: t.Hijau,
        playerId: haidar,
        isKeeper: true,
      },
      { seriesId: series.id, teamId: t.Putih, playerId: bobby, isKeeper: true },
      { seriesId: series.id, teamId: t.Biru, playerId: bagus, isKeeper: true },
      { seriesId: series.id, teamId: t.Hijau, playerId: evan },
    ]);

    // Hijau 0-0 Putih, Hijau 2-0 Biru, Putih 0-1 Biru: Haidar 2 CS, Bagus dan Bobby 1 CS.
    await addMatch(db, seasonId, t.Hijau, t.Putih, [0, 0]);
    await addMatch(db, seasonId, t.Hijau, t.Biru, [2, 0]);
    await addMatch(db, seasonId, t.Putih, t.Biru, [0, 1]);
    // Belum selesai dan beda tanggal tanpa susunan: tidak dihitung.
    await addMatch(db, seasonId, t.Hijau, t.Putih, null);
    await addMatch(
      db,
      seasonId,
      t.Hijau,
      t.Putih,
      [0, 0],
      "finished",
      "2026-12-08T06:00:00+07:00",
    );

    const stats = await queryKeeperStats(db, seasonId);
    expect(
      stats.map(({ name, games, cleanSheets }) => [name, cleanSheets, games]),
    ).toEqual([
      ["Haidar", 2, 2],
      ["Bagus", 1, 2],
      ["Bobby", 1, 2],
    ]);
    expect(stats[0].team?.name).toBe("Hijau");
  });
});
