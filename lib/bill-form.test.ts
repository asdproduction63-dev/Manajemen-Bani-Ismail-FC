import { expect, it } from "vitest";

import { parseBillForm, type BillFormValues } from "@/lib/bill-form";

const valid: BillFormValues = {
  title: " Biaya  lapangan ",
  totalAmount: "750.000",
  splitMethod: "per_team",
  dueDate: "2026-12-20",
  scope: "match",
  matchId: "7",
  description: " ",
};
const errorsFor = (patch: Partial<BillFormValues>) => {
  const result = parseBillForm({ ...valid, ...patch }, [7]);
  return result.ok ? [] : Object.keys(result.errors);
};

it("merapikan tagihan yang valid", () => {
  expect(parseBillForm(valid, [7])).toEqual({
    ok: true,
    data: {
      title: "Biaya lapangan",
      totalAmount: 750_000,
      splitMethod: "per_team",
      dueDate: "2026-12-20",
      matchId: 7,
      description: null,
    },
  });
  expect(errorsFor({ dueDate: "", scope: "season", matchId: "" })).toEqual([]);
});

it("menolak isian yang salah", () => {
  expect(errorsFor({ title: " ", totalAmount: "abc" })).toEqual([
    "title",
    "totalAmount",
  ]);
  expect(errorsFor({ splitMethod: "bebas" })).toEqual(["splitMethod"]);
  expect(errorsFor({ dueDate: "2026-02-30" })).toEqual(["dueDate"]);
  expect(errorsFor({ dueDate: "0226-12-20" })).toEqual(["dueDate"]);
  expect(errorsFor({ matchId: "99" })).toEqual(["matchId"]);
});

it("laga diabaikan untuk iuran musim dan wajib untuk biaya laga", () => {
  const season = parseBillForm({ ...valid, scope: "season" }, [7]);
  expect(season.ok && season.data.matchId).toBeNull();
  expect(errorsFor({ matchId: "" })).toEqual(["matchId"]);
  expect(errorsFor({ scope: "lain" })).toEqual(["scope"]);
});
