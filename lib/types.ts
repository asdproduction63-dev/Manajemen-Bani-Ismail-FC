export type Team = {
  id: number;
  name: string;
  shortName: string;
  color: string | null;
};

export type MatchStatus = "scheduled" | "live" | "finished" | "cancelled";

export type Match = {
  id: number;
  homeTeam: Team;
  awayTeam: Team;
  /** ISO 8601 dengan zona waktu. */
  matchDate: string;
  venue: string | null;
  status: MatchStatus;
  homeScore: number | null;
  awayScore: number | null;
};

/** Laga di panel admin, beserta catatan panitia. */
export type AdminMatch = Match & { notes: string | null };

/** Isi halaman detail pertandingan. */
export type MatchDetail = {
  match: Match;
  seasonName: string;
  /** Catatan panitia, mis. jadwal belum dikonfirmasi. */
  notes: string | null;
  /** Pertemuan lain kedua tim di musim yang sama, urut tanggal. */
  meetings: Match[];
};

export type StandingRow = {
  position: number;
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
};

export type HomeData = {
  seasonName: string;
  /** Laga yang sedang berlangsung, atau laga terjadwal terdekat. */
  featured: Match | null;
  standings: StandingRow[];
  /** Urut dari yang paling dekat. */
  upcoming: Match[];
  /** Urut dari yang paling baru. */
  results: Match[];
};

export type TeamProfile = {
  standing: StandingRow;
  upcoming: Match[];
  results: Match[];
};

/** Pemain aktif beserta timnya. */
export type Player = { id: number; name: string; team: Team };

export type BillShare = {
  id: number;
  /** Nama tim atau pemain yang ditagih. */
  name: string;
  team: Team | null;
  /** Terisi bila yang ditagih seorang pemain, bukan tim. */
  playerId: number | null;
  amount: number;
  status: "unpaid" | "paid";
  /** ISO 8601; hanya terisi bila sudah dibayar. */
  paidAt: string | null;
  notes: string | null;
};

export type Bill = {
  id: number;
  title: string;
  description: string | null;
  splitMethod: "per_team" | "per_player";
  /** Tanggal saja, YYYY-MM-DD. */
  dueDate: string | null;
  status: "open" | "closed" | "cancelled";
  /** Laga terkait untuk biaya lapangan; null untuk iuran musim. */
  matchId: number | null;
  shares: BillShare[];
};

/** Tagihan di panel admin, beserta total biaya yang ditulis admin. */
export type AdminBill = Bill & { totalAmount: number };

export type AgendaCategory = "training" | "meeting" | "event" | "other";

/** Kegiatan selain pertandingan yang diinput admin. */
export type AgendaItem = {
  id: number;
  title: string;
  description: string | null;
  category: AgendaCategory;
  startAt: string;
  endAt: string | null;
  location: string | null;
};
