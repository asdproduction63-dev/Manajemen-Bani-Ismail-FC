import { describe, expect, it } from "vitest";

import {
  deleteMemberAccount,
  queryAccounts,
  resetMemberPassword,
} from "@/lib/db/mutations/accounts";
import {
  createMemberAccount,
  findMemberProfile,
} from "@/lib/db/mutations/members";
import { assignTeam, insertPlayer } from "@/lib/db/mutations/players";
import { insertSeries } from "@/lib/db/mutations/series";
import { joinSeries } from "@/lib/db/mutations/signups";
import {
  approveSignup,
  rejectSignup,
  unapproveSignup,
} from "@/lib/db/mutations/waitlist";
import { queryPlayerDirectory } from "@/lib/db/queries/player-directory";
import { querySquads } from "@/lib/db/queries/players";
import { queryLineupCounts, queryWaitlist } from "@/lib/db/queries/waitlist";
import { parsePlayerForm } from "@/lib/player-form";
import { accounts, players, seasons, sessions } from "@/lib/db/schema";
import {
  addAdmin,
  addPlayer,
  addSeason,
  addTeams,
  createTestDb,
} from "@/lib/db/testing";
import { parseSeriesForm, toSeriesFormValues } from "@/lib/series-form";
import { eq } from "drizzle-orm";

// Jumat sebelum series: bursa terbuka, pendaftaran terbuka.
const FRIDAY = new Date("2026-12-18T12:00:00+07:00");

async function setup() {
  const db = await createTestDb();
  const seasonId = await addSeason(db);
  const ids = await addTeams(db, ["Tim Hijau", "Tim Hitam"]);
  const evan = await addPlayer(db, ids["Tim Hijau"], "Evan");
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
  const signUp = async (username: string, playerId: number | null) => {
    const user = await createMemberAccount(db, {
      name: username,
      username,
      password: "kata-sandi-panjang",
      playerId,
    });
    if (!user.ok) throw new Error(user.reason);
    expect(await joinSeries(db, series.id, user.userId, FRIDAY)).toBe("joined");
    return user.userId;
  };
  return { db, ids, evan, series, signUp };
}

describe("daftar tunggu", () => {
  it("menyetujui ke tim pemain sendiri, lalu mengembalikan ke menunggu", async () => {
    const { db, ids, series, evan, signUp } = await setup();
    const userId = await signUp("evan", evan);
    expect((await queryWaitlist(db, series.id))[0].status).toBe("waiting");

    expect(
      await approveSignup(
        db,
        { seriesId: series.id, userId, teamId: ids["Tim Hijau"] },
        null,
        FRIDAY,
      ),
    ).toEqual({ ok: true, createdPlayer: false, transferred: false });
    expect(await queryWaitlist(db, series.id)).toMatchObject([
      { status: "approved", assignedTeamId: ids["Tim Hijau"] },
    ]);
    expect(await queryLineupCounts(db, series.id)).toEqual({
      [ids["Tim Hijau"]]: 1,
    });

    // Pemain yang punya tim liga tidak bisa jadi cadangan.
    expect(
      await approveSignup(
        db,
        { seriesId: series.id, userId, teamId: null },
        null,
        FRIDAY,
      ),
    ).toEqual({ ok: false, reason: "reserve_has_team" });

    expect(await unapproveSignup(db, series.id, userId)).toBe(true);
    expect((await queryWaitlist(db, series.id))[0].status).toBe("waiting");
    expect(await queryLineupCounts(db, series.id)).toEqual({});
  });

  it("akun tanpa pemain dibuatkan pemain baru; tim lain lewat bursa", async () => {
    const { db, ids, series, evan, signUp } = await setup();
    const fresh = await signUp("anto", null);
    // Cadangan untuk akun tanpa pemain: dibuatkan pemain umum tanpa tim.
    expect(
      await approveSignup(
        db,
        { seriesId: series.id, userId: fresh, teamId: null },
        null,
        FRIDAY,
      ),
    ).toMatchObject({ ok: true, createdPlayer: true });
    expect(await queryWaitlist(db, series.id)).toMatchObject([
      { status: "reserve", currentTeamId: null },
    ]);
    expect(await queryLineupCounts(db, series.id)).toEqual({ 0: 1 });
    expect(
      await approveSignup(
        db,
        { seriesId: series.id, userId: fresh, teamId: ids["Tim Hitam"] },
        null,
        FRIDAY,
      ),
    ).toMatchObject({ ok: true, createdPlayer: false, transferred: false });
    const profile = await findMemberProfile(db, fresh);
    const [created] = await db
      .select()
      .from(players)
      .where(eq(players.id, profile!.playerId!));
    expect(created).toMatchObject({ name: "anto", teamId: ids["Tim Hitam"] });

    const evanUser = await signUp("evan", evan);
    expect(
      await approveSignup(
        db,
        { seriesId: series.id, userId: evanUser, teamId: ids["Tim Hitam"] },
        null,
        FRIDAY,
      ),
    ).toMatchObject({ ok: true, transferred: true });
    const [moved] = await db.select().from(players).where(eq(players.id, evan));
    expect(moved.teamId).toBe(ids["Tim Hitam"]);

    // Batas pemain musim berlaku juga untuk pemain baru dari daftar tunggu.
    await db.update(seasons).set({ squadLimit: 2 });
    const third = await signUp("trico", null);
    expect(
      await approveSignup(
        db,
        { seriesId: series.id, userId: third, teamId: ids["Tim Hitam"] },
        null,
        FRIDAY,
      ),
    ).toEqual({ ok: false, reason: "squad_full", limit: 2 });
  });

  it("menolak menghapus pendaftaran dan susunannya", async () => {
    const { db, ids, series, evan, signUp } = await setup();
    const userId = await signUp("evan", evan);
    await approveSignup(
      db,
      { seriesId: series.id, userId, teamId: ids["Tim Hijau"] },
      null,
      FRIDAY,
    );
    expect(await rejectSignup(db, series.id, userId)).toBe(true);
    expect(await queryWaitlist(db, series.id)).toEqual([]);
    expect(await queryLineupCounts(db, series.id)).toEqual({});
    expect(await rejectSignup(db, series.id, userId)).toBe(false);
  });
});

describe("kelola akun", () => {
  it("ganti kata sandi mengeluarkan sesi, hapus akun hanya untuk pemain", async () => {
    const { db, evan, signUp } = await setup();
    const admin = await addAdmin(db);
    const userId = await signUp("evan", evan);
    await db.insert(sessions).values({
      id: "s1",
      userId,
      token: "t1",
      expiresAt: new Date(Date.now() + 60_000),
    });
    const [before] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.userId, userId));

    expect(await resetMemberPassword(db, userId, "sandi-baru-panjang")).toBe(
      "ok",
    );
    const [after] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.userId, userId));
    expect(after.password).not.toBe(before.password);
    expect(after.password).not.toContain("sandi-baru-panjang");
    expect(await db.select().from(sessions)).toEqual([]);

    expect(await resetMemberPassword(db, admin, "sandi-baru-panjang")).toBe(
      "not_member",
    );
    expect(await deleteMemberAccount(db, admin)).toBe("not_member");
    expect(await deleteMemberAccount(db, "tidak-ada")).toBe("not_found");

    expect(
      (await queryAccounts(db)).map(({ username, role }) => [username, role]),
    ).toEqual([
      ["evan", "member"],
      ["admin-1", "admin"],
    ]);
    expect(await deleteMemberAccount(db, userId)).toBe("ok");
    expect((await queryAccounts(db)).map(({ username }) => username)).toEqual([
      "admin-1",
    ]);
    // Pemainnya tetap ada.
    expect(
      await db.select().from(players).where(eq(players.id, evan)),
    ).toHaveLength(1);
  });
});

describe("pemain umum", () => {
  it("ditambah tanpa tim, lalu dimasukkan ke tim liga sekali", async () => {
    const { db, ids } = await setup();
    const added = await insertPlayer(db, null, {
      name: "Fadil",
      jerseyNumber: null,
      isActive: true,
    });
    if (!added.ok) throw new Error("insert");
    expect(added.player.teamId).toBeNull();
    expect((await querySquads(db)).map(({ name }) => name)).not.toContain(
      "Fadil",
    );
    expect(
      (await queryPlayerDirectory(db)).find(({ name }) => name === "Fadil"),
    ).toMatchObject({ teamId: null });

    expect(await assignTeam(db, added.player.id, ids["Tim Hitam"])).toEqual({
      ok: true,
    });
    expect(await assignTeam(db, added.player.id, ids["Tim Hijau"])).toEqual({
      ok: false,
      reason: "has_team",
    });
    await db.update(seasons).set({ squadLimit: 1 });
    const other = await insertPlayer(db, null, {
      name: "Agil",
      jerseyNumber: null,
      isActive: true,
    });
    if (!other.ok) throw new Error("insert");
    expect(await assignTeam(db, other.player.id, ids["Tim Hitam"])).toEqual({
      ok: false,
      reason: "squad_full",
      limit: 1,
    });
  });

  it("nama ganda ditolak di seluruh daftar umum", () => {
    expect(
      parsePlayerForm(
        { name: " evan ", jerseyNumber: "", status: "aktif" },
        [{ name: "Evan" }],
        "all",
      ),
    ).toMatchObject({
      ok: false,
      errors: { name: expect.stringContaining("daftar pemain") },
    });
  });
});
