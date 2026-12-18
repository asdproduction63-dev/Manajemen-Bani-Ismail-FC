import { describe, expect, it } from "vitest";

import { parsePlayerForm, toPlayerFormValues } from "@/lib/player-form";

describe("parsePlayerForm", () => {
  it("merapikan nama dan mengubah nomor punggung jadi angka", () => {
    expect(
      parsePlayerForm(
        { name: "  Budi   Santoso ", jerseyNumber: "7", status: "aktif" },
        [],
      ),
    ).toEqual({
      ok: true,
      data: { name: "Budi Santoso", jerseyNumber: 7, isActive: true },
    });
    expect(
      parsePlayerForm(
        { name: "Andi", jerseyNumber: "", status: "nonaktif" },
        [],
      ),
    ).toEqual({
      ok: true,
      data: { name: "Andi", jerseyNumber: null, isActive: false },
    });
  });

  it("menolak nama kosong, nama ganda di tim, dan nomor tidak wajar", () => {
    const result = parsePlayerForm(
      { name: "andi", jerseyNumber: "100", status: "cadangan" },
      [{ name: "Andi" }],
    );
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(Object.keys(result.errors).sort()).toEqual([
        "jerseyNumber",
        "name",
        "status",
      ]);
    expect(
      parsePlayerForm({ name: " ", jerseyNumber: "-1", status: "aktif" }, [])
        .ok,
    ).toBe(false);
  });

  it("mengisi form dari pemain yang ada", () => {
    expect(
      toPlayerFormValues({
        id: 1,
        teamId: 2,
        name: "Andi",
        jerseyNumber: 9,
        isActive: false,
      }),
    ).toEqual({ name: "Andi", jerseyNumber: "9", status: "nonaktif" });
  });
});
