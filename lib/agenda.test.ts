import { describe, expect, it } from "vitest";

import { buildAgenda, groupAgenda } from "@/lib/agenda";
import type { AgendaItem, Bill, Match } from "@/lib/types";

const TODAY = "2026-12-17"; // Kamis

const team = (id: number, name: string) => ({
  id,
  name,
  shortName: name,
  color: null,
});
const match = (
  id: number,
  matchDate: string,
  status: Match["status"] = "scheduled",
): Match => ({
  id,
  homeTeam: team(1, "Tim Putih"),
  awayTeam: team(2, "Tim Oren"),
  matchDate,
  venue: "Namuja",
  status,
  homeScore: null,
  awayScore: null,
});
const bill = (id: number, dueDate: string | null, paid = false): Bill => ({
  id,
  title: `Tagihan ${id}`,
  description: null,
  splitMethod: "per_team",
  dueDate,
  status: "open",
  matchId: null,
  shares: [
    {
      id,
      name: "Tim Putih",
      team: null, playerId: null,
      amount: 100_000,
      status: paid ? "paid" : "unpaid",
      paidAt: null,
      notes: null,
    },
  ],
});
const item = (
  id: number,
  startAt: string,
  endAt: string | null = null,
): AgendaItem => ({
  id,
  title: `Latihan ${id}`,
  description: null,
  category: "training",
  startAt,
  endAt,
  location: null,
});

const build = (
  matches: Match[] = [],
  bills: Bill[] = [],
  items: AgendaItem[] = [],
) => buildAgenda({ matches, bills, items }, TODAY);

describe("buildAgenda", () => {
  it("menggabungkan tiga sumber urut waktu, tenggat di atas jam", () => {
    const entries = build(
      [match(1, "2026-12-20T08:00:00+07:00")],
      [bill(1, "2026-12-20")],
      [item(1, "2026-12-20T06:00:00+07:00", "2026-12-20T07:30:00+07:00")],
    );
    expect(entries.map(({ key }) => key)).toEqual([
      "tagihan-1",
      "kegiatan-1",
      "laga-1",
    ]);
    expect(entries[1].time).toBe("06.00 sampai 07.30");
    expect(entries[2].href).toBe("/pertandingan/1");
  });

  it("membuang yang sudah lewat, laga selesai atau batal, dan tagihan lunas", () => {
    expect(
      build(
        [
          match(1, "2026-12-16T20:00:00+07:00"),
          match(2, "2026-12-20T20:00:00+07:00", "cancelled"),
          match(3, "2026-12-20T20:00:00+07:00", "finished"),
        ],
        [bill(1, "2026-12-20", true), bill(2, null), bill(3, "2026-12-10")],
      ),
    ).toEqual([]);
  });

  it("memakai tanggal WIB, bukan UTC", () => {
    // 22.45 UTC tanggal 19 = 05.45 WIB tanggal 20.
    expect(build([match(1, "2026-12-19T22:45:00Z")])[0]).toMatchObject({
      date: "2026-12-20",
      time: "05.45",
    });
  });
});

describe("groupAgenda", () => {
  it("membagi hari ini, minggu ini, bulan ini, dan akan datang", () => {
    const groups = groupAgenda(
      build(
        [],
        [],
        [
          item(1, "2026-12-17T19:00:00+07:00"),
          item(2, "2026-12-20T19:00:00+07:00"),
          item(3, "2026-12-21T19:00:00+07:00"),
          item(4, "2027-01-03T19:00:00+07:00"),
        ],
      ),
      TODAY,
    );
    expect(groups.map(({ label, days }) => [label, days[0].date])).toEqual([
      ["Hari ini", "2026-12-17"],
      ["Minggu ini", "2026-12-20"],
      ["Bulan ini", "2026-12-21"],
      ["Akan datang", "2027-01-03"],
    ]);
  });

  it("di hari Minggu, hari Senin masuk kelompok berikutnya", () => {
    const entries = build([], [], [item(1, "2026-12-21T19:00:00+07:00")]);
    expect(groupAgenda(entries, "2026-12-20")[0].label).toBe("Bulan ini");
  });

  it("menyatukan entri setanggal dalam satu hari", () => {
    const entries = build(
      [],
      [],
      [
        item(1, "2026-12-20T06:00:00+07:00"),
        item(2, "2026-12-20T19:00:00+07:00"),
      ],
    );
    expect(groupAgenda(entries, TODAY)[0].days).toHaveLength(1);
  });
});
