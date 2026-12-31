import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  varchar,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

// Tabel akun dan sesi milik Better Auth. Nama kolom di kode harus sama dengan
// nama field-nya; pemetaan nama tabel ada di lib/auth/config.ts.

/** Akun admin. Kata sandinya (hash) ada di tabel accounts. */
export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    /** Dipakai untuk masuk, selalu huruf kecil. */
    username: text("username").notNull().unique(),
    /** Wajib ada menurut Better Auth, tetapi situs ini tidak memakainya. */
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    /** Hanya "admin" yang diterima API admin; sengaja tanpa nilai bawaan. */
    role: text("role", { enum: ["admin", "member"] }).notNull(),
    /** Pemain yang diakui akun ini; satu pemain hanya untuk satu akun. */
    playerId: integer("player_id")
      .unique()
      .references((): AnyPgColumn => players.id, { onDelete: "set null" }),
    /** Titik rumah, hanya untuk menghitung jarak ke lapangan bagi pemilik akun. */
    homeLat: doublePrecision("home_lat"),
    homeLng: doublePrecision("home_lng"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("users_role_known", sql`${table.role} in ('admin', 'member')`),
    check(
      "users_home_point",
      sql`(${table.homeLat} is null) = (${table.homeLng} is null)
        and coalesce(${table.homeLat} between -90 and 90, true)
        and coalesce(${table.homeLng} between -180 and 180, true)`,
    ),
    check(
      "users_username_lowercase",
      sql`${table.username} = lower(${table.username})`,
    ),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    /** Hash kata sandi. */
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("accounts_user_idx").on(table.userId),
    unique("accounts_provider_account_unique").on(
      table.providerId,
      table.accountId,
    ),
  ],
);

export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

/** Pembatas percobaan masuk; di database karena server bisa lebih dari satu. */
export const rateLimits = pgTable("rate_limits", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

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

export const seasons = pgTable(
  "seasons",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: varchar("name", { length: 120 }).notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    status: seasonStatus("status").notNull().default("draft"),
    /** Pemain aktif maksimal per tim untuk bursa transfer; null berarti tanpa batas. */
    squadLimit: integer("squad_limit"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "seasons_squad_limit_positive",
      sql`${table.squadLimit} is null or ${table.squadLimit} > 0`,
    ),
  ],
);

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
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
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
    check(
      "matches_distinct_teams",
      sql`${table.homeTeamId} <> ${table.awayTeamId}`,
    ),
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
    // Kosong untuk pemain umum (futsal, mini soccer) yang belum masuk tim liga.
    teamId: integer("team_id").references(() => teams.id, {
      onDelete: "restrict",
    }),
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

/**
 * Satu gol dalam satu laga: pencetaknya dan, bila ada, pemberi assist.
 * Statistik pemain dihitung dari tabel ini, tidak disimpan terpisah.
 */
export const matchGoals = pgTable(
  "match_goals",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    matchId: integer("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    /**
     * Tim yang mendapat gol. Pencetaknya pemain tim ini, kecuali gol bunuh
     * diri: pencetaknya pemain tim lawan.
     */
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
    scorerId: integer("scorer_id")
      .notNull()
      .references(() => players.id, { onDelete: "restrict" }),
    assistId: integer("assist_id").references(() => players.id, {
      onDelete: "restrict",
    }),
    isOwnGoal: boolean("is_own_goal").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("match_goals_match_idx").on(table.matchId),
    index("match_goals_scorer_idx").on(table.scorerId),
    index("match_goals_assist_idx").on(table.assistId),
    check(
      "match_goals_assist_not_scorer",
      sql`${table.assistId} is null or ${table.assistId} <> ${table.scorerId}`,
    ),
    check(
      "match_goals_own_goal_no_assist",
      sql`not ${table.isOwnGoal} or ${table.assistId} is null`,
    ),
  ],
);

/**
 * Riwayat pindah tim. Tim pemain saat ini tetap di players.team_id; tabel ini
 * mencatat kapan ia pindah, supaya tim pemain pada tanggal laga lama bisa
 * dihitung ulang.
 */
export const playerTransfers = pgTable(
  "player_transfers",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    playerId: integer("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    fromTeamId: integer("from_team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
    toTeamId: integer("to_team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "restrict" }),
    seasonId: integer("season_id").references(() => seasons.id, {
      onDelete: "set null",
    }),
    transferredAt: timestamp("transferred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    index("player_transfers_player_idx").on(
      table.playerId,
      table.transferredAt,
    ),
    index("player_transfers_season_idx").on(table.seasonId),
    check(
      "player_transfers_distinct_teams",
      sql`${table.fromTeamId} <> ${table.toTeamId}`,
    ),
  ],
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
    /** Tagihan HTM satu series; pendaftar series otomatis masuk sebagai peserta. */
    seriesId: integer("series_id")
      .unique()
      .references((): AnyPgColumn => seriesInfo.id, { onDelete: "set null" }),
    title: varchar("title", { length: 120 }).notNull(),
    description: text("description"),
    totalAmount: integer("total_amount").notNull(),
    splitMethod: billSplitMethod("split_method").notNull(),
    dueDate: date("due_date"),
    status: billStatus("status").notNull().default("open"),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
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
    confirmedBy: text("confirmed_by").references(() => users.id, {
      onDelete: "set null",
    }),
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
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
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

/**
 * Info satu hari main (series): jam sewa lapangan, lokasi, HTM, kontak, cara
 * bayar, dan catatan panitia. Laganya tetap di tabel matches.
 */
export const seriesInfo = pgTable(
  "series_info",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    seasonId: integer("season_id").references(() => seasons.id, {
      onDelete: "set null",
    }),
    /** Tanggal main di WIB; satu info per tanggal. */
    playDate: date("play_date").notNull().unique(),
    title: varchar("title", { length: 60 }).notNull(),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }),
    venue: varchar("venue", { length: 120 }),
    venueAddress: text("venue_address"),
    venueLat: doublePrecision("venue_lat"),
    venueLng: doublePrecision("venue_lng"),
    mapsUrl: text("maps_url"),
    feePlayer: integer("fee_player"),
    feeKeeper: integer("fee_keeper"),
    contactName: varchar("contact_name", { length: 80 }),
    /** Nomor WhatsApp berformat internasional tanpa tanda +, mis. 628... */
    contactWhatsapp: varchar("contact_whatsapp", { length: 20 }),
    paymentInfo: text("payment_info"),
    notes: text("notes"),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    check(
      "series_info_end_after_start",
      sql`${table.endAt} is null or ${table.endAt} > ${table.startAt}`,
    ),
    check(
      "series_info_venue_point",
      sql`(${table.venueLat} is null) = (${table.venueLng} is null)
        and coalesce(${table.venueLat} between -90 and 90, true)
        and coalesce(${table.venueLng} between -180 and 180, true)`,
    ),
    check(
      "series_info_fees_not_negative",
      sql`coalesce(${table.feePlayer}, 0) >= 0 and coalesce(${table.feeKeeper}, 0) >= 0`,
    ),
  ],
);

export const lineupRole = pgEnum("lineup_role", [
  "player",
  "captain",
  "acting_captain",
]);

/**
 * Susunan pemain satu series. team_id kosong berarti cadangan seluruh tim.
 * Pemain yang belum terdaftar ditulis sebagai guest_name.
 */
export const seriesLineup = pgTable(
  "series_lineup",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    seriesId: integer("series_id")
      .notNull()
      .references(() => seriesInfo.id, { onDelete: "cascade" }),
    teamId: integer("team_id").references(() => teams.id, {
      onDelete: "restrict",
    }),
    playerId: integer("player_id").references(() => players.id, {
      onDelete: "cascade",
    }),
    guestName: varchar("guest_name", { length: 80 }),
    role: lineupRole("role").notNull().default("player"),
    isKeeper: boolean("is_keeper").notNull().default(false),
  },
  (table) => [
    index("series_lineup_series_idx").on(table.seriesId),
    unique("series_lineup_series_player_unique").on(
      table.seriesId,
      table.playerId,
    ),
    check(
      "series_lineup_one_person",
      sql`num_nonnulls(${table.playerId}, ${table.guestName}) = 1`,
    ),
  ],
);

/** Pemain yang mendaftar ikut satu series; admin yang membagi ke tim. */
export const seriesSignups = pgTable(
  "series_signups",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    seriesId: integer("series_id")
      .notNull()
      .references(() => seriesInfo.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("series_signups_series_user_unique").on(
      table.seriesId,
      table.userId,
    ),
  ],
);

export type SeasonRow = typeof seasons.$inferSelect;
export type TeamRow = typeof teams.$inferSelect;
export type MatchRow = typeof matches.$inferSelect;
export type NewMatchRow = typeof matches.$inferInsert;
