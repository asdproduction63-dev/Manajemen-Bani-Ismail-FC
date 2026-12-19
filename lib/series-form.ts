import { formatPoint, parsePoint } from "@/lib/geo";
import type { SeriesInfo } from "@/lib/series";

export const TITLE_MAX = 60;
export const VENUE_MAX = 120;
export const CONTACT_MAX = 80;
export const TEXT_MAX = 1500;
export const FEE_MAX = 10_000_000;
export const RESERVE_MAX = 20;
export const GUEST_NAME_MAX = 80;

export type SeriesFormField =
  | "title"
  | "playDate"
  | "startTime"
  | "endTime"
  | "venue"
  | "venueAddress"
  | "venuePoint"
  | "mapsUrl"
  | "feePlayer"
  | "feeKeeper"
  | "contactName"
  | "contactWhatsapp"
  | "paymentInfo"
  | "notes";

export const SERIES_FIELDS: SeriesFormField[] = [
  "title",
  "playDate",
  "startTime",
  "endTime",
  "venue",
  "venueAddress",
  "venuePoint",
  "mapsUrl",
  "feePlayer",
  "feeKeeper",
  "contactName",
  "contactWhatsapp",
  "paymentInfo",
  "notes",
];

export type SeriesFormValues = Record<SeriesFormField, string>;
export type SeriesFormErrors = Partial<Record<SeriesFormField, string>>;
export type SeriesInput = Omit<SeriesInfo, "id" | "lineup">;

const wibTime = (iso: string) =>
  new Date(Date.parse(iso) + 7 * 60 * 60 * 1000).toISOString().slice(11, 16);

export function toSeriesFormValues(
  series: SeriesInfo | null,
): SeriesFormValues {
  return {
    title: series?.title ?? "",
    playDate: series?.playDate ?? "",
    startTime: series ? wibTime(series.startAt) : "",
    endTime: series?.endAt ? wibTime(series.endAt) : "",
    venue: series?.venue ?? "",
    venueAddress: series?.venueAddress ?? "",
    venuePoint: series?.venuePoint ? formatPoint(series.venuePoint) : "",
    mapsUrl: series?.mapsUrl ?? "",
    feePlayer: series?.feePlayer == null ? "" : String(series.feePlayer),
    feeKeeper: series?.feeKeeper == null ? "" : String(series.feeKeeper),
    contactName: series?.contactName ?? "",
    contactWhatsapp: series?.contactWhatsapp ?? "",
    paymentInfo: series?.paymentInfo ?? "",
    notes: series?.notes ?? "",
  };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function validDate(raw: string): boolean {
  if (!DATE.test(raw)) return false;
  const time = Date.parse(`${raw}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(raw);
}

/** Nomor WA: 08..., +62..., atau 62..., boleh berspasi atau bertanda hubung. */
export function normalizeWhatsapp(raw: string): string | null {
  const digits = raw.replace(/[\s().-]/g, "").replace(/^\+/, "");
  if (!/^\d+$/.test(digits)) return null;
  const number = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return /^[1-9]\d{7,14}$/.test(number) ? number : null;
}

function parseFee(raw: string): number | null | undefined {
  const value = raw.replace(/[.\s]/g, "");
  if (!value) return null;
  if (!/^\d+$/.test(value)) return undefined;
  const fee = Number(value);
  return fee <= FEE_MAX ? fee : undefined;
}

function parseUrl(raw: string): string | null | undefined {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export type SeriesFormResult =
  { ok: true; data: SeriesInput } | { ok: false; errors: SeriesFormErrors };

export function parseSeriesForm(values: SeriesFormValues): SeriesFormResult {
  const errors: SeriesFormErrors = {};
  const text = (field: SeriesFormField) => values[field].trim();
  const title = text("title");
  const venue = text("venue");
  const contactName = text("contactName");
  const paymentInfo = text("paymentInfo");
  const notes = text("notes");

  if (!title) errors.title = "Isi nama series, mis. Series 3.";
  else if (title.length > TITLE_MAX)
    errors.title = `Nama paling panjang ${TITLE_MAX} huruf.`;

  const playDate = text("playDate");
  if (!validDate(playDate)) errors.playDate = "Isi tanggal main.";

  const startTime = text("startTime");
  const endTime = text("endTime");
  if (!TIME.test(startTime)) errors.startTime = "Isi jam mulai, mis. 05:45.";
  if (endTime && !TIME.test(endTime))
    errors.endTime = "Isi jam selesai, mis. 09:00, atau kosongkan.";
  else if (endTime && TIME.test(startTime) && endTime <= startTime)
    errors.endTime = "Jam selesai harus setelah jam mulai.";

  if (venue.length > VENUE_MAX)
    errors.venue = `Lokasi paling panjang ${VENUE_MAX} huruf.`;

  const venueAddress = text("venueAddress");
  if (venueAddress.length > TEXT_MAX)
    errors.venueAddress = `Paling panjang ${TEXT_MAX} huruf.`;
  const rawPoint = text("venuePoint");
  const venuePoint = rawPoint ? parsePoint(rawPoint) : null;
  if (rawPoint && !venuePoint)
    errors.venuePoint = "Tulis koordinat, mis. -6.312345, 106.678901.";

  const mapsUrl = parseUrl(text("mapsUrl"));
  if (mapsUrl === undefined)
    errors.mapsUrl = "Tempel link lengkap yang diawali https://.";

  const feePlayer = parseFee(text("feePlayer"));
  const feeKeeper = parseFee(text("feeKeeper"));
  if (feePlayer === undefined)
    errors.feePlayer = "Tulis angka rupiah saja, mis. 50000.";
  if (feeKeeper === undefined)
    errors.feeKeeper = "Tulis angka rupiah saja, mis. 35000.";

  if (contactName.length > CONTACT_MAX)
    errors.contactName = `Nama paling panjang ${CONTACT_MAX} huruf.`;
  const rawWhatsapp = text("contactWhatsapp");
  const contactWhatsapp = rawWhatsapp ? normalizeWhatsapp(rawWhatsapp) : null;
  if (rawWhatsapp && !contactWhatsapp)
    errors.contactWhatsapp = "Tulis nomor WhatsApp, mis. 0812 3456 7890.";

  if (paymentInfo.length > TEXT_MAX)
    errors.paymentInfo = `Paling panjang ${TEXT_MAX} huruf.`;
  if (notes.length > TEXT_MAX)
    errors.notes = `Paling panjang ${TEXT_MAX} huruf.`;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      title,
      playDate,
      startAt: `${playDate}T${startTime}:00+07:00`,
      endAt: endTime ? `${playDate}T${endTime}:00+07:00` : null,
      venue: venue || null,
      venueAddress: venueAddress || null,
      venuePoint,
      mapsUrl: mapsUrl ?? null,
      feePlayer: feePlayer ?? null,
      feeKeeper: feeKeeper ?? null,
      contactName: contactName || null,
      contactWhatsapp,
      paymentInfo: paymentInfo || null,
      notes: notes || null,
    },
  };
}

/** Isian susunan dari admin: pemain terdaftar plus nama cadangan. */
export type LineupInput = {
  players: {
    playerId: number;
    role: "player" | "captain" | "acting_captain";
    isKeeper: boolean;
  }[];
  reserves: string[];
};

const ROLES = new Set(["player", "captain", "acting_captain"]);

export function parseLineupBody(
  body: Record<string, unknown>,
): { ok: true; data: LineupInput } | { ok: false; error: string } {
  const { players, reserves } = body;
  if (!Array.isArray(players) || !Array.isArray(reserves))
    return {
      ok: false,
      error: "Susunan harus berisi daftar pemain dan cadangan.",
    };

  const seen = new Set<number>();
  const parsed: LineupInput["players"] = [];
  for (const item of players) {
    if (typeof item !== "object" || item === null)
      return { ok: false, error: "Data pemain tidak dikenali." };
    const { playerId, role, isKeeper } = item as Record<string, unknown>;
    if (
      typeof playerId !== "number" ||
      !Number.isInteger(playerId) ||
      playerId <= 0 ||
      typeof role !== "string" ||
      !ROLES.has(role) ||
      typeof isKeeper !== "boolean"
    )
      return { ok: false, error: "Data pemain tidak dikenali." };
    if (seen.has(playerId))
      return { ok: false, error: "Ada pemain yang tercatat dua kali." };
    seen.add(playerId);
    parsed.push({
      playerId,
      role: role as LineupInput["players"][number]["role"],
      isKeeper,
    });
  }

  const names: string[] = [];
  for (const raw of reserves) {
    if (typeof raw !== "string")
      return { ok: false, error: "Nama cadangan harus berupa teks." };
    const name = raw.trim();
    if (!name) continue;
    if (name.length > GUEST_NAME_MAX)
      return {
        ok: false,
        error: `Nama cadangan paling panjang ${GUEST_NAME_MAX} huruf.`,
      };
    names.push(name);
  }
  if (names.length > RESERVE_MAX)
    return { ok: false, error: `Cadangan paling banyak ${RESERVE_MAX} nama.` };

  return { ok: true, data: { players: parsed, reserves: names } };
}
