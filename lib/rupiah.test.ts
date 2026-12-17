import { expect, it } from "vitest";

import { parseRupiah, rupiahError, toRupiahInput } from "@/lib/rupiah";

it.each([
  ["150000", 150_000],
  ["150.000", 150_000],
  [" Rp 1.500.000 ", 1_500_000],
  ["Rp.50.000", 50_000],
  ["150.5", null],
  ["1.50.000", null],
  ["150,5", null],
  ["-5", null],
  ["", null],
])("parseRupiah(%j) = %j", (text, amount) => {
  expect(parseRupiah(text)).toBe(amount);
});

it("menjelaskan nominal yang ditolak", () => {
  expect(rupiahError("", "total biaya")).toBe("Isi total biaya.");
  expect(rupiahError("0", "total biaya")).toContain("lebih dari nol");
  expect(rupiahError("1500000000", "total biaya")).toContain("terlalu besar");
  expect(rupiahError("150.000", "total biaya")).toBeNull();
});

it("toRupiahInput bisa dibaca kembali", () => {
  expect(parseRupiah(toRupiahInput(1_250_000))).toBe(1_250_000);
});
