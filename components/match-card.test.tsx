import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MatchCard } from "@/components/match-card";
import type { Match, MatchStatus } from "@/lib/types";

function makeMatch(status: MatchStatus, score: [number, number] | null = null): Match {
  return {
    id: 7,
    homeTeam: { id: 1, name: "Tim Putih", shortName: "Putih", color: "#ffffff" },
    awayTeam: { id: 2, name: "Tim Oren", shortName: "Oren", color: "#ef6c00" },
    matchDate: "2026-12-19T22:45:00.000Z",
    venue: "Namuja Mini Soccer",
    status,
    homeScore: score?.[0] ?? null,
    awayScore: score?.[1] ?? null,
  };
}

/** Teks yang terbaca, tanpa tag. */
const text = (match: Match, props = {}) =>
  renderToStaticMarkup(<MatchCard match={match} {...props} />)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

describe("MatchCard", () => {
  it("laga terjadwal: jam WIB, tanggal, dan lokasi", () => {
    const out = text(makeMatch("scheduled"));
    expect(out).toContain("pukul 05.45");
    expect(out).toContain("melawan");
    expect(out).toContain("Namuja Mini Soccer");
    expect(out).toMatch(/Min(ggu)?, 20 Des/);
  });

  it("laga live dan selesai menampilkan skor", () => {
    expect(text(makeMatch("live", [2, 1]))).toContain("skor 2 – lawan 1 Live");
    expect(text(makeMatch("finished", [3, 3]))).toContain("skor 3 – lawan 3 Selesai");
  });

  it("laga batal menampilkan keterangan dan jam semula", () => {
    expect(text(makeMatch("cancelled"))).toContain("Batal semula pukul 05.45");
  });

  it("tanggal dan lokasi bisa disembunyikan di bawah judul kelompok", () => {
    const out = text(makeMatch("scheduled"), { showDate: false, showVenue: false });
    expect(out).not.toContain("Namuja");
    expect(out).not.toMatch(/20 Des/);
  });

  it("menautkan ke halaman detail pertandingan", () => {
    expect(renderToStaticMarkup(<MatchCard match={makeMatch("scheduled")} />)).toContain(
      'href="/pertandingan/7"',
    );
  });
});

describe("MatchCard laga selesai", () => {
  const html = (score: [number, number]) =>
    renderToStaticMarkup(<MatchCard match={makeMatch("finished", score)} />);
  const mutedSides = (markup: string) =>
    [...markup.matchAll(/<span class="flex min-w-0[^"]*">/g)].map((m) => m[0].includes("text-muted"));

  it("meredupkan tim yang kalah", () => {
    expect(mutedSides(html([3, 1]))).toEqual([false, true]);
    expect(mutedSides(html([0, 2]))).toEqual([true, false]);
  });

  it("seri: kedua tim tetap terang", () => {
    expect(mutedSides(html([2, 2]))).toEqual([false, false]);
  });
});

describe("MatchCard laga batal yang sempat punya skor", () => {
  it("tidak menampilkan skornya", () => {
    const out = text(makeMatch("cancelled", [3, 1]));
    expect(out).toContain("Batal");
    expect(out).not.toContain("skor");
  });
});
