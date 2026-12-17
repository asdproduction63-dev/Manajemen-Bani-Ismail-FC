import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { BillCard } from "@/components/patungan/bill-card";
import type { Bill, Match } from "@/lib/types";

const team = (id: number, name: string) => ({
  id,
  name,
  shortName: name,
  color: null,
});
const match: Match = {
  id: 7,
  homeTeam: team(1, "Tim Putih"),
  awayTeam: team(2, "Tim Oren"),
  matchDate: "2026-12-20T05:45:00+07:00",
  venue: null,
  status: "scheduled",
  homeScore: null,
  awayScore: null,
};
const bill: Bill = {
  id: 1,
  title: "Biaya lapangan",
  description: null,
  splitMethod: "per_team",
  dueDate: null,
  status: "open",
  matchId: null,
  shares: [],
};
const render = (patch: Partial<Bill>, related: Match | null = null) =>
  renderToStaticMarkup(
    <BillCard
      bill={{ ...bill, ...patch }}
      match={related}
      today="2026-12-17"
    />,
  )
    .replace(/<[^>]+>/g, " ")
    .replace(/[\s\u00a0]+/g, " ");

it("tidak menulis angka nol saat peserta belum dipilih", () => {
  const text = render({});
  expect(text).toContain("Belum ada peserta");
  expect(text).toContain("Satu musim");
  expect(text).not.toMatch(/Rp 0|0 dari 0|Belum lunas/);
});

it("menyebut laga terkait dan tagihan yang ditutup", () => {
  const text = render({ status: "closed", matchId: 7 }, match);
  expect(text).toContain("Tim Putih lawan Tim Oren");
  expect(text).toContain("sudah ditutup");
});
