import { describe, expect, it } from "vitest";

import {
  claimPlayer,
  createMemberAccount,
  findMemberProfile,
  saveHome,
} from "@/lib/db/mutations/members";
import { deletePlayer } from "@/lib/db/mutations/players";
import { insertSeries } from "@/lib/db/mutations/series";
import { joinSeries, leaveSeries } from "@/lib/db/mutations/signups";
import { queryClaimablePlayers } from "@/lib/db/queries/members";
import { queryPlayerDirectory } from "@/lib/db/queries/player-directory";
import { querySignups } from "@/lib/db/queries/signups";
import {
  addMatch,
  addPlayer,
  addSeason,
  addTeams,
  createTestDb,
} from "@/lib/db/testing";
import { distanceKm, formatKm, parsePoint } from "@/lib/geo";
import { parseSignUp } from "@/lib/member-form";
import { withdrawDeadline } from "@/lib/series";
import { parseSeriesForm, toSeriesFormValues } from "@/lib/series-form";
import { matchGoals } from "@/lib/db/schema";

async function setup() {
  const db = await createTestDb();
  const seasonId = await addSeason(db);
  const ids = await addTeams(db, ["Tim Hijau", "Tim Hitam"]);
  const evan = await addPlayer(db, ids["Tim Hijau"], "Evan");
  const gelby = await addPlayer(db, ids["Tim Hitam"], "Gelby");
  return { db, seasonId, ids, evan, gelby };
}

const account = (username: string, playerId: number | null) => ({
  name: username,
  username,
  password: "kata-sandi-panjang",
  playerId,
});

describe("akun pemain", () => {
  it("membuat akun, menolak nama pengguna dan pemain yang sudah dipakai", async () => {
    const { db, evan } = await setup();
    const first = await createMemberAccount(db, account("evan", evan));
    expect(first.ok).toBe(true);
    expect(await createMemberAccount(db, account("evan", null))).toEqual({
      ok: false,
      reason: "username_taken",
    });
    expect(await createMemberAccount(db, account("evan2", evan))).toEqual({
      ok: false,
      reason: "player_taken",
    });
    expect(await createMemberAccount(db, account("evan3", 999))).toEqual({
      ok: false,
      reason: "player_not_found",
    });

    if (!first.ok) return;
    const profile = await findMemberProfile(db, first.userId);
    expect(profile).toMatchObject({
      role: "member",
      playerId: evan,
      home: null,
    });
    // Pemain yang sudah diakui tidak ditawarkan ke akun lain.
    expect((await queryClaimablePlayers(db)).map(({ name }) => name)).toEqual([
      "Gelby",
    ]);
    expect(
      (await queryClaimablePlayers(db, first.userId)).map(({ name }) => name),
    ).toEqual(["Evan", "Gelby"]);
  });

  it("titik rumah dan ganti nama pemain", async () => {
    const { db, evan, gelby } = await setup();
    const a = await createMemberAccount(db, account("satu", evan));
    const b = await createMemberAccount(db, account("dua", null));
    if (!a.ok || !b.ok) throw new Error("gagal");
    expect(await claimPlayer(db, b.userId, evan)).toBe("player_taken");
    expect(await claimPlayer(db, b.userId, gelby)).toBe("ok");
    await saveHome(db, b.userId, { lat: -6.3, lng: 106.7 });
    expect((await findMemberProfile(db, b.userId))?.home).toEqual({
      lat: -6.3,
      lng: 106.7,
    });
    await saveHome(db, b.userId, null);
    expect((await findMemberProfile(db, b.userId))?.home).toBeNull();
  });

  it("form daftar memeriksa isian", () => {
    const result = parseSignUp({
      name: " ",
      username: "Ada Spasi",
      password: "pendek",
      passwordAgain: "pendek",
      playerId: "abc",
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual([
      "name",
      "password",
      "playerId",
      "username",
    ]);
  });
});

describe("daftar ikut series", () => {
  it("ikut sampai mulai, tarik nama sampai Sabtu 07.00 WIB", async () => {
    const { db, seasonId, evan } = await setup();
    const parsed = parseSeriesForm({
      ...toSeriesFormValues(null),
      title: "Series 3",
      playDate: "2026-12-20",
      startTime: "05:45",
    });
    if (!parsed.ok) throw new Error("form");
    const series = await insertSeries(db, parsed.data, {
      createdBy: null,
      seasonId,
    });
    if (series === "date_taken") throw new Error("tanggal");
    const user = await createMemberAccount(db, account("evan", evan));
    if (!user.ok) throw new Error("akun");

    expect(withdrawDeadline("2026-12-20")).toBe("2026-12-19T00:00:00.000Z");
    const friday = new Date("2026-12-18T12:00:00+07:00");
    expect(await joinSeries(db, series.id, user.userId, friday)).toBe("joined");
    expect(await joinSeries(db, series.id, user.userId, friday)).toBe("joined");
    expect(await querySignups(db, series.id)).toMatchObject([
      { name: "Evan", teamName: "Tim Hijau" },
    ]);

    const saturday = new Date("2026-12-19T07:00:00+07:00");
    expect(await leaveSeries(db, series.id, user.userId, saturday)).toBe(
      "locked",
    );
    expect(await leaveSeries(db, series.id, user.userId, friday)).toBe("left");
    expect(await querySignups(db, series.id)).toEqual([]);

    const started = new Date("2026-12-20T05:45:00+07:00");
    expect(await joinSeries(db, series.id, user.userId, started)).toBe(
      "closed",
    );
    expect(await joinSeries(db, 999, user.userId, friday)).toBe("not_found");
  });
});

describe("hapus pemain", () => {
  it("menolak pemain bergol, menghapus yang belum punya catatan", async () => {
    const { db, seasonId, ids, evan, gelby } = await setup();
    const matchId = await addMatch(
      db,
      seasonId,
      ids["Tim Hijau"],
      ids["Tim Hitam"],
      [1, 0],
    );
    await db.insert(matchGoals).values({
      matchId,
      teamId: ids["Tim Hijau"],
      scorerId: evan,
      assistId: null,
    });
    const user = await createMemberAccount(db, account("gelby", gelby));
    if (!user.ok) throw new Error("akun");

    expect(await deletePlayer(db, evan)).toBe("has_goals");
    expect(await deletePlayer(db, gelby)).toBe("deleted");
    expect(await deletePlayer(db, gelby)).toBe("not_found");
    // Akun yang mengakuinya tetap ada, hanya dilepas.
    expect((await findMemberProfile(db, user.userId))?.playerId).toBeNull();
    expect(await queryPlayerDirectory(db)).toMatchObject([
      { name: "Evan", goals: 1, assists: 0, hasAccount: false },
    ]);
  });
});

describe("lokasi", () => {
  it("membaca koordinat dari teks dan link Google Maps", () => {
    expect(parsePoint("-6.312345, 106.678901")).toEqual({
      lat: -6.312345,
      lng: 106.678901,
    });
    expect(
      parsePoint(
        "https://www.google.com/maps/place/X/@-6.3,106.6,17z/data=!3d-6.31!4d106.67",
      ),
    ).toEqual({ lat: -6.31, lng: 106.67 });
    expect(parsePoint("https://maps.google.com/?q=-6.2%2C106.8")).toEqual({
      lat: -6.2,
      lng: 106.8,
    });
    expect(parsePoint("Namuja")).toBeNull();
    expect(parsePoint("120, 10")).toBeNull();
  });

  it("menghitung jarak garis lurus", () => {
    // Monas ke Bundaran HI sekitar 2,3 km.
    const km = distanceKm(
      { lat: -6.175392, lng: 106.827153 },
      { lat: -6.195, lng: 106.823 },
    );
    expect(km).toBeGreaterThan(2);
    expect(km).toBeLessThan(2.5);
    expect(formatKm(0.42)).toBe("420 m");
    expect(formatKm(12.345)).toBe("12,3 km");
  });
});
