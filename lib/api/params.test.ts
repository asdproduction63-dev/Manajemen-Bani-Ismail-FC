import { describe, expect, it } from "vitest";

import { readOptionalInt } from "@/lib/api/params";

const read = (query: string, max?: number) =>
  readOptionalInt(new URLSearchParams(query), "batas", { label: "angka", max });

describe("readOptionalInt", () => {
  it("null bila parameter tidak ada", () => {
    expect(read("")).toEqual({ value: null });
  });

  it("menerima bilangan bulat dalam rentang", () => {
    expect(read("batas=5", 50)).toEqual({ value: 5 });
    expect(read("batas=50", 50)).toEqual({ value: 50 });
  });

  it.each(["abc", "0", "-1", "1.5", "1e3", "", " 3", "51"])(
    "menolak %j",
    (raw) => {
      expect(read(`batas=${encodeURIComponent(raw)}`, 50)).toHaveProperty("error");
    },
  );
});
