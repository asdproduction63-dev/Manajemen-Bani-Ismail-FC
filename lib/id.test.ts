import { expect, it } from "vitest";

import { parseId } from "@/lib/id";

it("hanya menerima id yang muat di kolom integer", () => {
  expect(parseId("12")).toBe(12);
  expect(parseId("2147483647")).toBe(2_147_483_647);
  for (const raw of ["", "0", "-1", "1.5", "abc", "2147483648", "9".repeat(30)]) {
    expect(parseId(raw)).toBeNull();
  }
});
