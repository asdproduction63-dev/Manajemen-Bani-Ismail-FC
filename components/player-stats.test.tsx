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
  byTeam: [{ team, goals, assists }],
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

  it("merinci gol dan assist per tim untuk pemain yang pernah pindah", () => {
    const biru = { id: 2, name: "Tim Biru", shortName: "Biru", color: null };
    const pindahan = {
      ...stat("Fahmi", 3, 2),
      team: biru,
      byTeam: [
        { team, goals: 2, assists: 0 },
        { team: biru, goals: 1, assists: 2 },
      ],
    };
    const html = text(
      renderToStaticMarkup(
        <PlayerStats stats={[stat("Andi", 4, 0), pindahan]} />,
      ),
    );
    expect(html).toMatch(
      /Fahmi Biru Per tim: Merah 2 gol; Biru 1 gol, 2 assist 3 2/,
    );
    // Pemain satu tim tidak diberi rincian.
    expect(html).not.toMatch(/Andi[^F]*Per tim/);
  });

  it("menjelaskan kapan statistik muncul bila belum ada gol", () => {
    expect(text(renderToStaticMarkup(<PlayerStats stats={[]} />))).toMatch(
      /Belum ada gol yang tercatat/,
    );
  });
});

describe("GoalPicker", () => {
  const opponent = { id: 2, name: "Tim Biru", shortName: "Biru", color: null };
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
        opponent={opponent}
        opponentPlayers={[]}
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

  it("menawarkan pemain lawan sebagai gol bunuh diri tanpa assist", () => {
    const html = renderToStaticMarkup(
      <GoalPicker
        team={team}
        score={1}
        players={players}
        opponent={opponent}
        opponentPlayers={[
          { id: 7, teamId: 2, name: "Caca", jerseyNumber: 3, isActive: true },
        ]}
        rows={[{ scorerId: "7", assistId: "", isOwnGoal: true }]}
        onChange={() => {}}
      />,
    );
    expect(html).toContain('label="Gol bunuh diri Biru"');
    expect(html).toMatch(/value="bunuh-diri-7" selected=""/);
    expect(html).toMatch(/<select[^>]*assist-0[^>]*disabled=""/);
  });

  it("meminta admin menambah pemain bila tim belum punya pemain", () => {
    const html = renderToStaticMarkup(
      <GoalPicker
        team={team}
        score={1}
        players={[]}
        opponent={opponent}
        opponentPlayers={[]}
        rows={[]}
        onChange={() => {}}
      />,
    );
    expect(text(html)).toMatch(/Belum ada pemain Tim Merah/);
  });
});
