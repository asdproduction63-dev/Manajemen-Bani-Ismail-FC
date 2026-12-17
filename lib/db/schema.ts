import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";

export const seasonStatus = pgEnum("season_status", [
  "draft",
  "active",
  "finished",
]);

export const matchStatus = pgEnum("match_status", [
  "scheduled",
  "live",
  "finished",
  "cancelled",
]);

export const seasons = pgTable("seasons", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 120 }).notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  status: seasonStatus("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const teams = pgTable("teams", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 80 }).notNull().unique(),
  shortName: varchar("short_name", { length: 20 }).notNull(),
  logoUrl: text("logo_url"),
  /** Warna seragam, format #rrggbb. */
  color: varchar("color", { length: 7 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const matches = pgTable(
  "matches",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    seasonId: integer("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    homeTeamId: integer("home_team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
    awayTeamId: integer("away_team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
    matchDate: timestamp("match_date", { withTimezone: true }).notNull(),
    venue: varchar("venue", { length: 120 }),
    status: matchStatus("status").notNull().default("scheduled"),
    homeScore: integer("home_score"),
    awayScore: integer("away_score"),
    notes: text("notes"),
    // Tabel user dibuat Better Auth (id bertipe teks) pada task autentikasi;
    // foreign key-nya ditambahkan di sana.
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("matches_season_date_idx").on(table.seasonId, table.matchDate),
    index("matches_home_team_idx").on(table.homeTeamId),
    index("matches_away_team_idx").on(table.awayTeamId),
    check("matches_distinct_teams", sql`${table.homeTeamId} <> ${table.awayTeamId}`),
    check(
      "matches_scores_non_negative",
      sql`coalesce(${table.homeScore}, 0) >= 0 and coalesce(${table.awayScore}, 0) >= 0`,
    ),
    // Klasemen hanya menghitung laga selesai, jadi laga selesai wajib punya skor.
    check(
      "matches_finished_has_score",
      sql`${table.status} <> 'finished' or (${table.homeScore} is not null and ${table.awayScore} is not null)`,
    ),
  ],
);

export const players = pgTable(
  "players",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 80 }).notNull(),
    position: varchar("position", { length: 40 }),
    jerseyNumber: integer("jersey_number"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("players_team_idx").on(table.teamId)],
);

export const billSplitMethod = pgEnum("bill_split_method", [
  "per_team",
  "per_player",
]);

export const billStatus = pgEnum("bill_status", [
  "open",
  "closed",
  "cancelled",
]);

export const billShareStatus = pgEnum("bill_share_status", ["unpaid", "paid"]);

/** Tagihan patungan. Semua nominal dalam rupiah penuh, tanpa pecahan. */
export const bills = pgTable(
  "bills",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    // Catatan uang tidak ikut terhapus saat musim dihapus.
    seasonId: integer("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "restrict" }),
    /** Laga terkait untuk biaya lapangan; null untuk iuran musim. */
    matchId: integer("match_id").references(() => matches.id, {
      onDelete: "set null",
    }),
    title: varchar("title", { length: 120 }).notNull(),
    description: text("description"),
    totalAmount: integer("total_amount").notNull(),
    splitMethod: billSplitMethod("split_method").notNull(),
    dueDate: date("due_date"),
    status: billStatus("status").notNull().default("open"),
    // Foreign key ke tabel user menyusul pada task autentikasi, seperti matches.
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("bills_season_status_idx").on(table.seasonId, table.status),
    index("bills_match_idx").on(table.matchId),
    check("bills_total_positive", sql`${table.totalAmount} > 0`),
  ],
);

/** Bagian tagihan milik satu tim atau satu pemain. */
export const billShares = pgTable(
  "bill_shares",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    billId: integer("bill_id")
      .notNull()
      .references(() => bills.id, { onDelete: "cascade" }),
    teamId: integer("team_id").references(() => teams.id, {
      onDelete: "restrict",
    }),
    playerId: integer("player_id").references(() => players.id, {
      onDelete: "restrict",
    }),
    amount: integer("amount").notNull(),
    status: billShareStatus("status").notNull().default("unpaid"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    confirmedBy: text("confirmed_by"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    // Satu peserta hanya sekali per tagihan; sekaligus indeks untuk bill_id.
    unique("bill_shares_bill_team_unique").on(table.billId, table.teamId),
    unique("bill_shares_bill_player_unique").on(table.billId, table.playerId),
    index("bill_shares_team_idx").on(table.teamId),
    index("bill_shares_player_idx").on(table.playerId),
    check("bill_shares_amount_positive", sql`${table.amount} > 0`),
    check(
      "bill_shares_one_participant",
      sql`num_nonnulls(${table.teamId}, ${table.playerId}) = 1`,
    ),
    check(
      "bill_shares_paid_has_date",
      sql`(${table.status} = 'paid') = (${table.paidAt} is not null)`,
    ),
  ],
);

export const agendaCategory = pgEnum("agenda_category", [
  "training",
  "meeting",
  "event",
  "other",
]);

/** Kegiatan selain pertandingan. Laga dan tenggat tagihan tidak disalin ke sini. */
export const agendaItems = pgTable(
  "agenda_items",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    seasonId: integer("season_id").references(() => seasons.id, {
      onDelete: "set null",
    }),
    title: varchar("title", { length: 100 }).notNull(),
    description: text("description"),
    category: agendaCategory("category").notNull(),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }),
    location: varchar("location", { length: 120 }),
    // Foreign key ke tabel user menyusul pada task autentikasi, seperti matches.
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("agenda_items_start_idx").on(table.startAt),
    check(
      "agenda_items_end_after_start",
      sql`${table.endAt} is null or ${table.endAt} > ${table.startAt}`,
    ),
  ],
);

export type SeasonRow = typeof seasons.$inferSelect;
export type TeamRow = typeof teams.$inferSelect;
export type MatchRow = typeof matches.$inferSelect;
export type NewMatchRow = typeof matches.$inferInsert;
