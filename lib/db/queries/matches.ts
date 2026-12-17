import { and, eq, gte, inArray, ne, or, sql, type SQL } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { matches, seasons, teams } from "@/lib/db/schema";
import type { AdminMatch, Match, MatchStatus } from "@/lib/types";

type MatchJoinRow = {
  id: number;
  match_date: Date | string;
  venue: string | null;
  status: MatchStatus;
  home_score: number | null;
  away_score: number | null;
  home_id: number;
  home_name: string;
  home_short_name: string;
  home_color: string | null;
  away_id: number;
  away_name: string;
  away_short_name: string;
  away_color: string | null;
};

export type MatchListOptions = {
  seasonId: number;
  /** Hanya laga yang melibatkan tim ini. */
  teamId?: number | null;
  limit: number;
};

/** Status yang dianggap "jadwal": laga yang belum selesai. */
export const FIXTURE_STATUSES: MatchStatus[] = ["scheduled", "live"];

/**
 * Jadwal satu musim, urut dari yang paling dekat. Bawaannya laga yang belum
 * selesai (live atau scheduled); laga terjadwal yang tanggalnya sudah lewat
 * tetap ikut sampai admin memasukkan hasil atau membatalkannya.
 */
export async function queryUpcomingMatches(
  db: Executor,
  {
    seasonId,
    teamId,
    limit,
    statuses = FIXTURE_STATUSES,
  }: MatchListOptions & { statuses?: MatchStatus[] },
): Promise<Match[]> {
  return selectMatches(db, {
    where: and(
      eq(matches.seasonId, seasonId),
      inArray(matches.status, statuses),
      teamId
        ? or(eq(matches.homeTeamId, teamId), eq(matches.awayTeamId, teamId))
        : undefined,
    ),
    orderBy: sql`${matches.matchDate} asc, ${matches.id} asc`,
    limit,
  });
}

/**
 * Laga yang masih dianggap "berikutnya" sampai sekian jam setelah jadwal mulai,
 * supaya laga yang sedang dimainkan tapi belum ditandai live tetap tampil.
 */
export const FEATURED_GRACE_HOURS = 3;

/**
 * Sorotan beranda: laga yang sedang live; bila tidak ada, laga terjadwal
 * terdekat yang belum lewat lebih dari FEATURED_GRACE_HOURS jam.
 * Laga terjadwal yang sudah lama lewat (hasil belum diisi) tidak disorot.
 */
export async function queryFeaturedMatch(
  db: Executor,
  { seasonId, now }: { seasonId: number; now?: Date },
): Promise<Match | null> {
  const reference = now ? sql`${now.toISOString()}::timestamptz` : sql`now()`;
  const notStale = gte(
    matches.matchDate,
    sql`${reference} - make_interval(hours => ${FEATURED_GRACE_HOURS})`,
  );

  const [match] = await selectMatches(db, {
    where: and(
      eq(matches.seasonId, seasonId),
      or(
        eq(matches.status, "live"),
        and(eq(matches.status, "scheduled"), notStale),
      ),
    ),
    // Laga live didahulukan, lalu yang paling dekat.
    orderBy: sql`(${matches.status} = 'live') desc, ${matches.matchDate} asc, ${matches.id} asc`,
    limit: 1,
  });
  return match ?? null;
}

/**
 * Laga selesai di satu musim, urut dari yang paling baru. Dengan
 * `includeCancelled`, laga batal yang tanggalnya sudah lewat ikut tampil
 * (halaman hasil menampilkannya tanpa skor).
 */
export async function queryRecentResults(
  db: Executor,
  {
    seasonId,
    teamId,
    limit,
    includeCancelled = false,
  }: MatchListOptions & { includeCancelled?: boolean },
): Promise<Match[]> {
  return selectMatches(db, {
    where: and(
      eq(matches.seasonId, seasonId),
      includeCancelled
        ? or(
            eq(matches.status, "finished"),
            and(eq(matches.status, "cancelled"), sql`${matches.matchDate} <= now()`),
          )
        : eq(matches.status, "finished"),
      teamId
        ? or(eq(matches.homeTeamId, teamId), eq(matches.awayTeamId, teamId))
        : undefined,
    ),
    orderBy: sql`${matches.matchDate} desc, ${matches.id} desc`,
    limit,
  });
}

export async function queryMatchById(
  db: Executor,
  id: number,
): Promise<Match | null> {
  const [match] = await selectMatches(db, {
    where: eq(matches.id, id),
    orderBy: sql`${matches.id}`,
    limit: 1,
  });
  return match ?? null;
}

/** Musim dan catatan panitia untuk satu laga; null bila laga tidak ada. */
export async function queryMatchContext(
  db: Executor,
  id: number,
): Promise<{ seasonId: number; seasonName: string; notes: string | null } | null> {
  const { rows } = await db.execute(sql`
    select ${matches.seasonId} as season_id, s.name as season_name, ${matches.notes} as notes
    from ${matches}
    join ${seasons} s on s.id = ${matches.seasonId}
    where ${matches.id} = ${id}
  `);
  const row = rows[0] as
    | { season_id: number; season_name: string; notes: string | null }
    | undefined;
  if (!row) return null;
  return {
    seasonId: Number(row.season_id),
    seasonName: row.season_name,
    notes: row.notes?.trim() || null,
  };
}

/** Catatan panitia per id laga dalam satu musim; laga tanpa catatan tidak ikut. */
async function queryMatchNotes(
  db: Executor,
  seasonId: number,
): Promise<Map<number, string>> {
  const { rows } = await db.execute(sql`
    select ${matches.id} as id, trim(${matches.notes}) as notes from ${matches}
    where ${matches.seasonId} = ${seasonId} and trim(${matches.notes}) <> ''
  `);
  return new Map(
    (rows as { id: number; notes: string }[]).map((row) => [Number(row.id), row.notes]),
  );
}

/** Batas aman satu musim; liga internal jauh di bawah angka ini. */
const ADMIN_MATCH_LIMIT = 500;

/** Semua laga satu musim, apa pun statusnya, beserta catatan panitia. */
export async function queryAdminMatches(
  db: Executor,
  seasonId: number,
): Promise<AdminMatch[]> {
  const [list, notes] = await Promise.all([
    queryUpcomingMatches(db, {
      seasonId,
      statuses: ["scheduled", "live", "finished", "cancelled"],
      limit: ADMIN_MATCH_LIMIT,
    }),
    queryMatchNotes(db, seasonId),
  ]);
  return list.map((match) => ({ ...match, notes: notes.get(match.id) ?? null }));
}

/**
 * Pertemuan lain dua tim di satu musim (kandang atau tandang), urut tanggal.
 * Laga `excludeId` (laga yang sedang dibuka) tidak ikut.
 */
export async function queryMeetings(
  db: Executor,
  {
    seasonId,
    teamIds: [teamA, teamB],
    excludeId,
    limit,
  }: { seasonId: number; teamIds: [number, number]; excludeId: number; limit: number },
): Promise<Match[]> {
  return selectMatches(db, {
    where: and(
      eq(matches.seasonId, seasonId),
      ne(matches.id, excludeId),
      or(
        and(eq(matches.homeTeamId, teamA), eq(matches.awayTeamId, teamB)),
        and(eq(matches.homeTeamId, teamB), eq(matches.awayTeamId, teamA)),
      ),
    ),
    orderBy: sql`${matches.matchDate} asc, ${matches.id} asc`,
    limit,
  });
}

async function selectMatches(
  db: Executor,
  { where, orderBy, limit }: { where: SQL | undefined; orderBy: SQL; limit: number },
): Promise<Match[]> {
  // Tabel matches tidak diberi alias karena kondisi `where` dari Drizzle
  // merujuk nama tabel lengkapnya.
  const { rows } = await db.execute(sql`
    select
      ${matches.id} as id, ${matches.matchDate} as match_date, ${matches.venue} as venue,
      ${matches.status} as status, ${matches.homeScore} as home_score, ${matches.awayScore} as away_score,
      h.id as home_id, h.name as home_name, h.short_name as home_short_name, h.color as home_color,
      a.id as away_id, a.name as away_name, a.short_name as away_short_name, a.color as away_color
    from ${matches}
    join ${teams} h on h.id = ${matches.homeTeamId}
    join ${teams} a on a.id = ${matches.awayTeamId}
    where ${where ?? sql`true`}
    order by ${orderBy}
    limit ${limit}
  `);

  return (rows as MatchJoinRow[]).map(toMatch);
}

/** Skor hanya resmi untuk laga live dan selesai; sisa skor di status lain tidak diteruskan. */
function toMatch(row: MatchJoinRow): Match {
  const hasScore = row.status === "live" || row.status === "finished";
  return {
    id: Number(row.id),
    homeTeam: {
      id: Number(row.home_id),
      name: row.home_name,
      shortName: row.home_short_name,
      color: row.home_color,
    },
    awayTeam: {
      id: Number(row.away_id),
      name: row.away_name,
      shortName: row.away_short_name,
      color: row.away_color,
    },
    matchDate: new Date(row.match_date).toISOString(),
    venue: row.venue,
    status: row.status,
    homeScore: hasScore ? row.home_score : null,
    awayScore: hasScore ? row.away_score : null,
  };
}
