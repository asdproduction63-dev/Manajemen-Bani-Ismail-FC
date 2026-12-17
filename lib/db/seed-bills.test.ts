import { describe, expect, it } from "vitest";

import { summarizeShares } from "@/lib/bills";
import { queryBills } from "@/lib/db/queries/bills";
import { seedBills } from "@/lib/db/seed-bills";
import { seedTargetProblem } from "@/lib/db/seed-target";
import { addSeason, addTeams, createTestDb } from "@/lib/db/testing";

describe("seedBills", () => {
  it("membuat tiga keadaan bayar dan tidak menggandakan saat diulang", async () => {
    const db = await createTestDb();
    const seasonId = await addSeason(db);
    await addTeams(db, ["A", "B", "C"]);

    expect(await seedBills(db)).toEqual({ created: 3 });
    expect(await seedBills(db)).toHaveProperty("skipped");

    const bills = await queryBills(db, seasonId);
    expect(bills).toHaveLength(3);
    expect(bills.every((bill) => bill.title.startsWith("Contoh: "))).toBe(true);
    expect(
      bills.map((bill) => summarizeShares(bill.shares).status).sort(),
    ).toEqual(["paid", "partial", "unpaid"]);
  });

  it("dilewati bila belum ada musim atau tim", async () => {
    const db = await createTestDb();
    expect(await seedBills(db)).toHaveProperty("skipped");
    await addSeason(db);
    expect(await seedBills(db)).toHaveProperty("skipped");
  });
});

describe("seedTargetProblem", () => {
  const main = "postgresql://u:p@ep-utama-pooler.region.neon.tech/db";

  it("menolak database utama, lewat pooler maupun langsung", () => {
    const direct = "postgresql://u:p@ep-utama.region.neon.tech/db";
    expect(seedTargetProblem(main, [main])).toContain("database utama");
    expect(seedTargetProblem(direct, [main])).toContain("database utama");
  });

  it("menolak bila tujuan kosong, rusak, atau pembandingnya tidak ada", () => {
    expect(seedTargetProblem(undefined, [main])).not.toBeNull();
    expect(seedTargetProblem("bukan-url", [main])).not.toBeNull();
    expect(seedTargetProblem(main, [undefined, ""])).not.toBeNull();
  });

  it("menerima branch lain", () => {
    const branch = "postgresql://u:p@ep-uji.region.neon.tech/db";
    expect(seedTargetProblem(branch, [main])).toBeNull();
  });
});
