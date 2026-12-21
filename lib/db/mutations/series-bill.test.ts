import { describe, expect, it } from "vitest";

import { createMemberAccount } from "@/lib/db/mutations/members";
import { savePayment } from "@/lib/db/mutations/bills";
import { insertSeries } from "@/lib/db/mutations/series";
import { joinSeries, leaveSeries } from "@/lib/db/mutations/signups";
import { rejectSignup } from "@/lib/db/mutations/waitlist";
import { queryAllBills } from "@/lib/db/queries/bills";
import {
  addAdmin,
  addPlayer,
  addSeason,
  addTeams,
  createTestDb,
} from "@/lib/db/testing";
import { parseSeriesForm, toSeriesFormValues } from "@/lib/series-form";

const FRIDAY = new Date("2026-12-18T12:00:00+07:00");

async function setup(feePlayer: string) {
  const db = await createTestDb();
  const seasonId = await addSeason(db);
  const ids = await addTeams(db, ["Tim Hijau"]);
  const evan = await addPlayer(db, ids["Tim Hijau"], "Evan");
  const parsed = parseSeriesForm({
    ...toSeriesFormValues(null),
    title: "Series 4",
    playDate: "2026-12-27",
    startTime: "05:45",
    feePlayer,
  });
  if (!parsed.ok) throw new Error("form");
  const series = await insertSeries(db, parsed.data, {
    createdBy: null,
    seasonId,
  });
  if (series === "date_taken") throw new Error("tanggal");
  const account = (username: string, playerId: number | null) =>
    createMemberAccount(db, {
      name: username,
      username,
      password: "kata-sandi-panjang",
      playerId,
    });
  const withPlayer = await account("evan", evan);
  const newcomer = await account("fadil", null);
  if (!withPlayer.ok || !newcomer.ok) throw new Error("akun");
  return {
    db,
    seasonId,
    seriesId: series.id,
    evan: withPlayer.userId,
    fadil: newcomer.userId,
  };
}

describe("tagihan HTM series", () => {
  it("pendaftar otomatis masuk patungan, keluar lagi bila tarik nama", async () => {
    const { db, seasonId, seriesId, evan, fadil } = await setup("50000");
    expect(await joinSeries(db, seriesId, evan, FRIDAY)).toBe("joined");
    expect(await joinSeries(db, seriesId, fadil, FRIDAY)).toBe("joined");
    expect(await joinSeries(db, seriesId, fadil, FRIDAY)).toBe("joined");

    let [bill] = await queryAllBills(db, seasonId);
    expect(bill).toMatchObject({
      title: "HTM Series 4",
      splitMethod: "per_player",
      totalAmount: 100000,
      dueDate: "2026-12-27",
    });
    // Akun tanpa pemain dibuatkan pemain umum dengan nama akunnya.
    expect(bill.shares.map(({ name, amount }) => [name, amount])).toEqual([
      ["Evan", 50000],
      ["fadil", 50000],
    ]);

    expect(await leaveSeries(db, seriesId, fadil, FRIDAY)).toBe("left");
    [bill] = await queryAllBills(db, seasonId);
    expect(bill.totalAmount).toBe(50000);
    expect(bill.shares.map(({ name }) => name)).toEqual(["Evan"]);

    // Yang sudah dibayar tetap tercatat walau pendaftarannya ditolak.
    const adminId = await addAdmin(db);
    await savePayment(
      db,
      { billId: bill.id, shareId: bill.shares[0].id, adminId },
      { status: "paid" },
    );
    expect(await rejectSignup(db, seriesId, evan)).toBe(true);
    [bill] = await queryAllBills(db, seasonId);
    expect(bill.shares).toMatchObject([{ name: "Evan", status: "paid" }]);
  });

  it("tagihan tanpa peserta dihapus", async () => {
    const filled = await setup("50000");
    await joinSeries(filled.db, filled.seriesId, filled.evan, FRIDAY);
    await leaveSeries(filled.db, filled.seriesId, filled.evan, FRIDAY);
    expect(await queryAllBills(filled.db, filled.seasonId)).toEqual([]);
  });

  it("HTM pemain kosong tidak membuat tagihan", async () => {
    const empty = await setup("");
    await joinSeries(empty.db, empty.seriesId, empty.evan, FRIDAY);
    expect(await queryAllBills(empty.db, empty.seasonId)).toEqual([]);
  });
});
