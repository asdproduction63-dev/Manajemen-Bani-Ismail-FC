import { expect, it } from "vitest";

import {
  distribute,
  draftTotal,
  listParticipants,
  parseShares,
  splitEvenly,
  toShareDraft,
} from "@/lib/bill-shares";
import type { AdminBill, BillShare } from "@/lib/types";

const teams = ["A", "B", "C"].map((name, index) => ({
  id: index + 1,
  name,
  shortName: name,
  color: null,
}));
const paid: BillShare = {
  id: 50,
  name: "A",
  team: teams[0],
  playerId: null,
  amount: 400_000,
  status: "paid",
  paidAt: "2026-12-01T00:00:00Z",
  notes: "tunai",
};
const bill = (shares: BillShare[] = []): AdminBill => ({
  id: 1,
  title: "Uji",
  description: null,
  splitMethod: "per_team",
  dueDate: null,
  status: "open",
  matchId: null,
  totalAmount: 1_000_000,
  shares,
});

it.each([
  [1_000_000, 3],
  [750_000, 7],
  [5, 3],
])(
  "splitEvenly(%i, %i) jumlahnya tepat dan selisihnya paling banyak 1",
  (total, count) => {
    const parts = splitEvenly(total, count);
    expect(parts.reduce((sum, part) => sum + part, 0)).toBe(total);
    expect(Math.max(...parts) - Math.min(...parts)).toBeLessThanOrEqual(1);
  },
);

it("membagi sisa hanya ke peserta yang belum bayar", () => {
  const current = bill([paid]);
  const participants = listParticipants(current, teams, []);
  const draft = distribute(current, participants, {
    ...toShareDraft(current),
    "tim-2": "",
    "tim-3": "",
  });
  expect(draft).toEqual({
    "tim-1": "400.000",
    "tim-2": "300.000",
    "tim-3": "300.000",
  });
  expect(draftTotal(draft)).toBe(1_000_000);
});

it("tidak mengubah share yang sudah dibayar", () => {
  const current = bill([paid]);
  const result = parseShares(current, listParticipants(current, teams, []), {
    "tim-1": "1",
    "tim-2": "600.000",
  });
  expect(result.ok && result.data[0]).toEqual(paid);
  expect(result.ok && result.data[1]).toMatchObject({
    amount: 600_000,
    status: "unpaid",
  });
});

it("menolak tanpa peserta dan nominal rusak", () => {
  const participants = listParticipants(bill(), teams, []);
  expect(parseShares(bill(), participants, {})).toMatchObject({
    errors: { peserta: expect.any(String) },
  });
  expect(parseShares(bill(), participants, { "tim-2": "0" })).toMatchObject({
    errors: { "tim-2": expect.any(String) },
  });
});

it("peserta lama yang tidak aktif tetap tampil", () => {
  const former = { ...paid, team: null, playerId: 9, name: "Budi" };
  const current = { ...bill([former]), splitMethod: "per_player" as const };
  expect(listParticipants(current, teams, []).map(({ key }) => key)).toEqual([
    "pemain-9",
  ]);
});
