import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import { QuickScore } from "@/components/beranda/quick-score";
import type { AdminMatch, Team } from "@/lib/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const team = (id: number, name: string): Team => ({
  id,
  name,
  shortName: name.slice(0, 3).toUpperCase(),
  color: null,
});
const biru = team(1, "Biru");
const hijau = team(2, "Hijau");
const hitam = team(3, "Hitam");

const match = (
  id: number,
  matchDate: string,
  patch: Partial<AdminMatch> = {},
): AdminMatch => ({
  id,
  homeTeam: biru,
  awayTeam: hijau,
  matchDate,
  venue: "Lapangan A",
  status: "scheduled",
  homeScore: null,
  awayScore: null,
  notes: null,
  ...patch,
});

const render = (matches: AdminMatch[]) =>
  renderToStaticMarkup(
    <QuickScore
      initialMatches={matches}
      teams={[biru, hijau, hitam]}
      players={[]}
      transfers={[]}
      initialGoals={[]}
      now="2026-12-20T00:30:00Z"
    />,
  )
    .replace(/<[^>]+>/g, " ")
    .replace(/[\s ]+/g, " ");

it("menampilkan laga hari ini dan laga lama yang belum ada hasilnya", () => {
  const text = render([
    match(1, "2026-12-19T23:00:00Z", { status: "live", homeScore: 1, awayScore: 0 }),
    match(2, "2026-12-20T01:00:00Z", { awayTeam: hitam }),
    match(3, "2026-12-13T00:00:00Z"),
    match(4, "2026-12-06T00:00:00Z", { status: "finished", homeScore: 2, awayScore: 2 }),
    match(5, "2026-12-27T00:00:00Z"),
    match(6, "2026-12-20T02:00:00Z", { status: "cancelled" }),
  ]);
  expect(text).toMatch(/Catat laga.*Perlu dicatat.*13 Des.*Isi skor.*unggul 1-0.*Ubah skor.*Biru lawan Hitam.*Isi skor/);
  expect(text).toContain("Biru lawan Hitam");
  // Laga selesai minggu lalu, jadwal minggu depan, dan laga batal tidak ikut.
  expect(text).not.toContain("2 - 2");
  expect(text.match(/Isi skor|Ubah skor|Koreksi/g)).toHaveLength(3);
  expect(text).toContain("Laga baru, tanpa jadwal");
});

it("mengarahkan ke laga baru bila hari ini tidak ada jadwal", () => {
  const text = render([]);
  expect(text).toContain("Tidak ada laga terjadwal hari ini");
  expect(text).toMatch(/Tim pertama.*Biru.*Hijau.*Hitam.*Tim kedua.*Lanjut isi skor/);
});
