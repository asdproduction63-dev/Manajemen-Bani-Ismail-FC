import { describe, expect, it } from "vitest";

import { isActiveBill, isOverdue, shareRange, sortBills, summarizeShares } from "@/lib/bills";
import type { Bill, BillShare } from "@/lib/types";

const share = (id: number, amount: number, paid: boolean): BillShare => ({
  id,
  name: `Peserta ${id}`,
  team: null, playerId: null,
  amount,
  status: paid ? "paid" : "unpaid",
  paidAt: null,
  notes: null,
});

const bill = (id: number, dueDate: string | null, shares: BillShare[]): Bill => ({
  id,
  title: `Tagihan ${id}`,
  description: null,
  splitMethod: "per_team",
  dueDate,
  status: "open",
  matchId: null,
  shares,
});

describe("summarizeShares", () => {
  it("menghitung terkumpul dari peserta yang sudah bayar", () => {
    expect(
      summarizeShares([share(1, 100, true), share(2, 200, false)]),
    ).toEqual({
      collected: 100,
      total: 300,
      paidCount: 1,
      count: 2,
      percent: 33,
      status: "partial",
    });
  });

  it("membedakan belum, sebagian, dan lunas semua", () => {
    expect(summarizeShares([share(1, 100, false)]).status).toBe("unpaid");
    expect(summarizeShares([share(1, 100, true)]).status).toBe("paid");
    expect(summarizeShares([])).toMatchObject({ status: "unpaid", percent: 0 });
  });

  it("tidak menulis 100% sebelum semua lunas", () => {
    expect(
      summarizeShares([share(1, 9999, true), share(2, 1, false)]).percent,
    ).toBe(99);
  });
});

describe("isOverdue", () => {
  it("lewat tenggat hanya bila tanggalnya sudah berlalu dan belum lunas", () => {
    const unpaid = [share(1, 100, false)];
    expect(isOverdue(bill(1, "2026-12-16", unpaid), "2026-12-17")).toBe(true);
    expect(isOverdue(bill(1, "2026-12-17", unpaid), "2026-12-17")).toBe(false);
    expect(isOverdue(bill(1, null, unpaid), "2026-12-17")).toBe(false);
    expect(
      isOverdue(bill(1, "2026-12-16", [share(1, 100, true)]), "2026-12-17"),
    ).toBe(false);
  });
});

describe("isActiveBill", () => {
  it("tidak aktif bila semua lunas atau ditutup admin", () => {
    const unpaid = bill(1, null, [share(1, 100, false)]);
    expect(isActiveBill(unpaid)).toBe(true);
    expect(isActiveBill({ ...unpaid, status: "closed" })).toBe(false);
    expect(isActiveBill(bill(1, null, [share(1, 100, true)]))).toBe(false);
  });
});

describe("sortBills", () => {
  it("menaruh yang belum lunas di atas, lalu menurut tenggat", () => {
    const sorted = sortBills([
      bill(1, "2026-12-01", [share(1, 100, true)]),
      bill(2, null, [share(1, 100, false)]),
      bill(3, "2026-12-20", [share(1, 100, false)]),
    ]);
    expect(sorted.map(({ id }) => id)).toEqual([3, 2, 1]);
  });
});

describe("shareRange", () => {
  it("mengembalikan nominal terkecil dan terbesar", () => {
    expect(shareRange([share(1, 50, false), share(2, 80, true)])).toEqual({
      min: 50,
      max: 80,
    });
    expect(shareRange([])).toBeNull();
  });
});
