import { describe, expect, it } from "vitest";

import {
  emptyFixtureMessage,
  fixtureFilterHref,
  parseFixtureFilter,
  readFixtureStatus,
  statusesFor,
} from "@/lib/fixture-filter";

describe("parseFixtureFilter", () => {
  it("bawaan: semua tim, semua jadwal", () => {
    expect(parseFixtureFilter({})).toEqual({ teamId: null, status: "semua" });
  });

  it("membaca tim dan status dari URL", () => {
    expect(parseFixtureFilter({ tim: "4", status: "batal" })).toEqual({
      teamId: 4,
      status: "batal",
    });
  });

  it.each([
    [{ tim: "abc" }, { teamId: null, status: "semua" }],
    [{ tim: "0" }, { teamId: null, status: "semua" }],
    [{ tim: "-2" }, { teamId: null, status: "semua" }],
    [{ tim: "99999999999999999999" }, { teamId: null, status: "semua" }],
    [{ status: "selesai" }, { teamId: null, status: "semua" }],
    [{ tim: ["2", "3"], status: ["live", "batal"] }, { teamId: 2, status: "live" }],
  ])("nilai asing kembali ke bawaan: %j", (params, expected) => {
    expect(parseFixtureFilter(params)).toEqual(expected);
  });
});

describe("statusesFor", () => {
  it("memetakan pilihan ke status laga", () => {
    expect(statusesFor("semua")).toEqual(["live", "scheduled"]);
    expect(statusesFor("akan-datang")).toEqual(["scheduled"]);
    expect(statusesFor("batal")).toEqual(["cancelled"]);
  });
});

describe("fixtureFilterHref", () => {
  it("tidak menulis nilai bawaan ke URL", () => {
    expect(fixtureFilterHref({ teamId: null, status: "semua" })).toBe("/jadwal");
    expect(fixtureFilterHref({ teamId: 3, status: "semua" })).toBe("/jadwal?tim=3");
    expect(fixtureFilterHref({ teamId: 3, status: "live" })).toBe("/jadwal?tim=3&status=live");
  });
});

describe("emptyFixtureMessage", () => {
  it("menyebut status dan tim yang dipilih", () => {
    expect(emptyFixtureMessage("batal", "Tim Oren")).toBe(
      "Tidak ada laga yang dibatalkan untuk Tim Oren.",
    );
    expect(emptyFixtureMessage("live", null)).toBe("Tidak ada laga yang sedang berlangsung.");
    expect(emptyFixtureMessage("semua", "Tim Biru")).toBe("Tim Biru belum punya jadwal pertandingan.");
    expect(emptyFixtureMessage("akan-datang", null)).toBe("Belum ada laga terjadwal.");
  });
});

describe("readFixtureStatus", () => {
  it("memakai bawaan saat kosong dan menolak nilai asing", () => {
    expect(readFixtureStatus(null)).toBe("semua");
    expect(readFixtureStatus("batal")).toBe("batal");
    expect(readFixtureStatus("asing")).toBeNull();
  });
});
