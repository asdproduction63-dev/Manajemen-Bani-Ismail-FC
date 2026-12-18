import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GoalPicker } from "@/components/admin/goal-picker";
import { PlayerStats } from "@/components/player-stats";
import type { PlayerStat } from "@/lib/types";

const team = { id: 1, name: "Tim Merah", shortName: "Merah", color: null };
const stat = (name: string, goals: number, assists: number): PlayerStat => ({
  id: name.length * 10 + goals,
  name,
  jerseyNumber: 9,
  team,
  goals,
  assists,
});
const text = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("PlayerStats", () => {
  it("menyorot pemain terbaik dan memberi peringkat sama untuk yang seri", () => {
    const html = renderToStaticMarkup(
      <PlayerStats
        stats={[stat("Andi", 3, 1), stat("Budi", 2, 0), stat("Caca", 2, 0)]}
      />,
    );
    expect(text(html)).toMatch(
      /Pemain terbaik 9 Andi Tim Merah 3 gol, 1 assist/,
    );
    // Budi dan Caca sama-sama peringkat 2.
    expect(text(html)).toMatch(/2 Budi Merah 2 0 2 Caca Merah 2 0/);
  });

  it("menyebut semua pemain bila pemain terbaik seri", () => {
    const html = text(
      renderToStaticMarkup(
        <PlayerStats stats={[stat("Andi", 2, 1), stat("Budi", 2, 1)]} />,
      ),
    );
    expect(html).toMatch(/Pemain terbaik \(sama kuat\)/);
  });

  it("menjelaskan kapan statistik muncul bila belum ada gol", () => {
    expect(text(renderToStaticMarkup(<PlayerStats stats={[]} />))).toMatch(
      /Belum ada gol yang tercatat/,
    );
  });
});

describe("GoalPicker", () => {
  const players = [
    { id: 5, teamId: 1, name: "Andi", jerseyNumber: 9, isActive: true },
    { id: 6, teamId: 1, name: "Budi", jerseyNumber: null, isActive: false },
  ];

  it("membuat satu baris per gol dan menyembunyikan pemain nonaktif", () => {
    const html = renderToStaticMarkup(
      <GoalPicker
        team={team}
        score={2}
        players={players}
        rows={[]}
        onChange={() => {}}
      />,
    );
    expect(html.match(/Pencetak gol \d/g)).toEqual([
      "Pencetak gol 1",
      "Pencetak gol 2",
    ]);
    expect(html).toContain("9. Andi");
    expect(html).not.toContain("Budi");
  });

  it("meminta admin menambah pemain bila tim belum punya pemain", () => {
    const html = renderToStaticMarkup(
      <GoalPicker
        team={team}
        score={1}
        players={[]}
        rows={[]}
        onChange={() => {}}
      />,
    );
    expect(text(html)).toMatch(/Belum ada pemain Tim Merah/);
  });
});
