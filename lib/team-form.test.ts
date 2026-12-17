import { expect, it } from "vitest";

import { parseTeamForm } from "@/lib/team-form";

const valid = { name: " Tim  Merah ", shortName: "Merah", color: "#C62828" };

it("merapikan isian yang valid", () => {
  expect(parseTeamForm(valid, [{ name: "Tim Biru" }])).toEqual({
    ok: true,
    data: { name: "Tim Merah", shortName: "Merah", color: "#c62828" },
  });
});

it("menolak nama ganda tanpa membedakan huruf besar", () => {
  expect(parseTeamForm(valid, [{ name: "tim merah" }])).toMatchObject({
    ok: false,
    errors: { name: expect.stringContaining("sudah dipakai") },
  });
});

it("menolak isian kosong, terlalu panjang, dan warna rusak", () => {
  const result = parseTeamForm(
    { name: " ", shortName: "a".repeat(21), color: "merah" },
    [],
  );
  expect(result.ok ? [] : Object.keys(result.errors)).toEqual([
    "name",
    "shortName",
    "color",
  ]);
});
