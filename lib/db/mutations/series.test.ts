import { describe, expect, it } from "vitest";

import {
  deleteSeries,
  insertSeries,
  replaceLineup,
  updateSeries,
} from "@/lib/db/mutations/series";
import { queryNextSeries, querySeriesList } from "@/lib/db/queries/series";
import {
  addMatch,
  addPlayer,
  addSeason,
  addTeams,
  createTestDb,
} from "@/lib/db/testing";
import { groupLineup } from "@/lib/series";
import { parseSeriesForm, toSeriesFormValues } from "@/lib/series-form";

const input = (playDate = "2026-12-20") => {
  const result = parseSeriesForm({
    ...toSeriesFormValues(null),
    title: "Series 3",
    playDate,
    startTime: "05:45",
    endTime: "09:00",
    venue: "Namuja Mini Soccer",
    mapsUrl: "https://maps.app.goo.gl/contoh",
    feePlayer: "50.000",
    feeKeeper: "35000",
    contactName: "Evan",
    contactWhatsapp: "0812-3456-7890",
    notes: "Baris satu\nBaris dua",
  });
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.data;
};

async function setup() {
  const db = await createTestDb();
  const seasonId = await addSeason(db);
  const ids = await addTeams(db, ["Tim Hijau", "Tim Hitam"]);
  return { db, seasonId, ids };
}

describe("info series", () => {
  it("menyimpan info dan menolak tanggal yang sama", async () => {
    const { db, seasonId } = await setup();
    const series = await insertSeries(db, input(), {
      createdBy: null,
      seasonId,
    });
    if (series === "date_taken") throw new Error("tak terduga");
    expect(series).toMatchObject({
      playDate: "2026-12-20",
      feePlayer: 50000,
      feeKeeper: 35000,
      contactWhatsapp: "6281234567890",
      notes: "Baris satu\nBaris dua",
    });
    expect(toSeriesFormValues(series)).toMatchObject({
      startTime: "05:45",
      endTime: "09:00",
    });
    expect(await insertSeries(db, input(), { createdBy: null, seasonId })).toBe(
      "date_taken",
    );

    const other = await insertSeries(db, input("2026-12-27"), {
      createdBy: null,
      seasonId,
    });
    if (other === "date_taken") throw new Error("tak terduga");
    expect(await updateSeries(db, other.id, input())).toBe("date_taken");
    expect(await updateSeries(db, 999, input("2027-01-03"))).toBeNull();
  });

  it("susunan mengikuti tim pemain dan membatasi satu kapten per tim", async () => {
    const { db, seasonId, ids } = await setup();
    const series = await insertSeries(db, input(), {
      createdBy: null,
      seasonId,
    });
    if (series === "date_taken") throw new Error("tak terduga");
    const evan = await addPlayer(db, ids["Tim Hijau"], "Evan");
    const by = await addPlayer(db, ids["Tim Hijau"], "By");
    const haidar = await addPlayer(db, ids["Tim Hijau"], "Haidar");
    const gelby = await addPlayer(db, ids["Tim Hitam"], "Gelby");

    expect(
      await replaceLineup(db, series.id, {
        players: [
          { playerId: evan, role: "captain", isKeeper: false },
          { playerId: by, role: "acting_captain", isKeeper: false },
        ],
        reserves: [],
      }),
    ).toEqual({ ok: false, reason: "two_captains", teamId: ids["Tim Hijau"] });

    const saved = await replaceLineup(db, series.id, {
      players: [
        { playerId: haidar, role: "player", isKeeper: true },
        { playerId: by, role: "player", isKeeper: false },
        { playerId: evan, role: "captain", isKeeper: false },
        { playerId: gelby, role: "captain", isKeeper: false },
      ],
      reserves: ["Yogi Triandi"],
    });
    if (!saved.ok) throw new Error(saved.reason);
    const teams = [
      {
        id: ids["Tim Hijau"],
        name: "Tim Hijau",
        shortName: "Hijau",
        color: null,
      },
      {
        id: ids["Tim Hitam"],
        name: "Tim Hitam",
        shortName: "Hitam",
        color: null,
      },
    ];
    const { squads, reserves } = groupLineup(saved.series.lineup, teams);
    expect(squads[0].entries.map((entry) => entry.name)).toEqual([
      "Evan",
      "By",
      "Haidar",
    ]);
    expect(squads[1].entries.map((entry) => entry.name)).toEqual(["Gelby"]);
    expect(reserves.map((entry) => entry.name)).toEqual(["Yogi Triandi"]);

    expect(
      await replaceLineup(db, series.id, {
        players: [{ playerId: 9999, role: "player", isKeeper: false }],
        reserves: [],
      }),
    ).toEqual({ ok: false, reason: "player_not_found" });
    // Susunan lama tetap utuh setelah simpanan yang ditolak.
    expect((await querySeriesList(db))[0].lineup).toHaveLength(5);
  });

  it("series berikutnya membawa jam kick off laga pertama hari itu", async () => {
    const { db, seasonId, ids } = await setup();
    await insertSeries(db, input(), { createdBy: null, seasonId });
    await addMatch(
      db,
      seasonId,
      ids["Tim Hijau"],
      ids["Tim Hitam"],
      null,
      "cancelled",
      "2026-12-20T05:50:00+07:00",
    );
    await addMatch(
      db,
      seasonId,
      ids["Tim Hitam"],
      ids["Tim Hijau"],
      null,
      "scheduled",
      "2026-12-20T06:18:00+07:00",
    );
    await addMatch(
      db,
      seasonId,
      ids["Tim Hijau"],
      ids["Tim Hitam"],
      null,
      "scheduled",
      "2026-12-20T06:00:00+07:00",
    );

    const next = await queryNextSeries(db, "2026-12-19");
    expect(next?.series.title).toBe("Series 3");
    expect(next?.kickoffAt).toBe("2026-12-19T23:00:00.000Z");
    expect(await queryNextSeries(db, "2026-12-21")).toBeNull();

    expect(await deleteSeries(db, next!.series.id)).toBe(true);
    expect(await queryNextSeries(db, "2026-12-19")).toBeNull();
  });
});

describe("parseSeriesForm", () => {
  it("menolak link bukan https, jam terbalik, dan nomor WA aneh", () => {
    const result = parseSeriesForm({
      ...toSeriesFormValues(null),
      title: "Series 3",
      playDate: "2026-02-31",
      startTime: "09:00",
      endTime: "05:45",
      mapsUrl: "javascript:alert(1)",
      feePlayer: "lima puluh",
      contactWhatsapp: "12ab",
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual([
      "contactWhatsapp",
      "endTime",
      "feePlayer",
      "mapsUrl",
      "playDate",
    ]);
  });
});
