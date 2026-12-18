// Helper pengujian: Postgres di memori (PGlite) dengan migrasi Drizzle yang asli.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

import { matches, players, seasons, teams, users } from "@/lib/db/schema";
import type { MatchStatus } from "@/lib/types";

export type TestDb = Awaited<ReturnType<typeof createTestDb>>;

export async function createTestDb() {
  const db = drizzle({ client: new PGlite() });
  await migrate(db, { migrationsFolder: "drizzle" });
  return db;
}

export async function addAdmin(db: TestDb, id = "admin-1") {
  await db.insert(users).values({
    id,
    name: "Panitia",
    username: id,
    email: `${id}@contoh.test`,
    role: "admin",
  });
  return id;
}

export async function addSeason(
  db: TestDb,
  name = "Liga 2026",
  status: "active" | "draft" | "finished" = "active",
) {
  const [row] = await db
    .insert(seasons)
    .values({ name, startDate: "2026-11-01", status })
    .returning({ id: seasons.id });
  return row.id;
}

/** Mengembalikan peta nama tim → id. */
export async function addTeams(db: TestDb, names: string[]) {
  const rows = await db
    .insert(teams)
    .values(names.map((name) => ({ name, shortName: name })))
    .returning({ id: teams.id, name: teams.name });
  return Object.fromEntries(rows.map((row) => [row.name, row.id]));
}

export async function addMatch(
  db: TestDb,
  seasonId: number,
  homeTeamId: number,
  awayTeamId: number,
  score: [number, number] | null,
  status: MatchStatus = score ? "finished" : "scheduled",
  matchDate = "2026-12-01T19:00:00+07:00",
) {
  const [row] = await db
    .insert(matches)
    .values({
      seasonId,
      homeTeamId,
      awayTeamId,
      matchDate: new Date(matchDate),
      status,
      homeScore: score?.[0] ?? null,
      awayScore: score?.[1] ?? null,
    })
    .returning({ id: matches.id });
  return row.id;
}

/** Mengembalikan id pemain baru. */
export async function addPlayer(
  db: TestDb,
  teamId: number,
  name: string,
  patch: Partial<typeof players.$inferInsert> = {},
) {
  const [row] = await db
    .insert(players)
    .values({ teamId, name, ...patch })
    .returning({ id: players.id });
  return row.id;
}
