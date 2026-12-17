import type { Match, MatchStatus, Team } from "@/lib/types";

const merah: Team = {
  id: 1,
  name: "Tim Merah",
  shortName: "Merah",
  color: "#c62828",
};
const putih: Team = {
  id: 2,
  name: "Tim Putih",
  shortName: "Putih",
  color: "#ffffff",
};
const hijau: Team = {
  id: 3,
  name: "Tim Hijau",
  shortName: "Hijau",
  color: "#2e7d32",
};
const kuning: Team = {
  id: 4,
  name: "Tim Kuning",
  shortName: "Kuning",
  color: "#f9c80e",
};
const hitam: Team = {
  id: 5,
  name: "Tim Hitam",
  shortName: "Hitam",
  color: "#1a1a1a",
};
const oranye: Team = {
  id: 6,
  name: "Tim Oranye",
  shortName: "Oranye",
  color: "#ef6c00",
};

export const mockTeams = [merah, putih, hijau, kuning, hitam, oranye];

function match(
  id: number,
  homeTeam: Team,
  awayTeam: Team,
  matchDate: string,
  venue: string,
  score?: [home: number, away: number],
): Match {
  const status: MatchStatus = score ? "finished" : "scheduled";
  return {
    id,
    homeTeam,
    awayTeam,
    matchDate,
    venue,
    status,
    homeScore: score?.[0] ?? null,
    awayScore: score?.[1] ?? null,
  };
}

export const mockMatches: Match[] = [
  match(1, merah, putih, "2026-11-28T19:00:00+07:00", "Lapangan A", [4, 2]),
  match(2, hijau, kuning, "2026-11-28T20:00:00+07:00", "Lapangan A", [3, 3]),
  match(3, hitam, oranye, "2026-11-28T20:00:00+07:00", "Lapangan B", [1, 5]),
  match(4, putih, hijau, "2026-12-05T19:00:00+07:00", "Lapangan A", [2, 1]),
  match(5, oranye, merah, "2026-12-05T20:00:00+07:00", "Lapangan A", [2, 2]),
  match(6, kuning, hitam, "2026-12-05T20:00:00+07:00", "Lapangan B", [6, 3]),
  match(7, merah, hijau, "2026-12-12T19:00:00+07:00", "Lapangan A", [5, 1]),
  match(8, kuning, oranye, "2026-12-12T20:00:00+07:00", "Lapangan A", [2, 4]),
  match(9, hitam, putih, "2026-12-12T20:00:00+07:00", "Lapangan B", [3, 3]),
  match(10, oranye, putih, "2026-12-19T19:00:00+07:00", "Lapangan A"),
  match(11, merah, kuning, "2026-12-19T20:00:00+07:00", "Lapangan A"),
  match(12, hijau, hitam, "2026-12-19T20:00:00+07:00", "Lapangan B"),
  match(13, putih, kuning, "2026-12-26T19:00:00+07:00", "Lapangan A"),
  match(14, hitam, merah, "2026-12-26T20:00:00+07:00", "Lapangan A"),
];
