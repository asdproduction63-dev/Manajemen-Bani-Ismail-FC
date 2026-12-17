const TIME_ZONE = "Asia/Jakarta";

const dayFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: TIME_ZONE,
});

const shortDayFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: TIME_ZONE,
});

const timeFormat = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: TIME_ZONE,
});

export const formatDay = (iso: string) => dayFormat.format(new Date(iso));
export const formatShortDay = (iso: string) =>
  shortDayFormat.format(new Date(iso));
export const formatTime = (iso: string) => timeFormat.format(new Date(iso));

export const formatSigned = (value: number) =>
  value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : "0";

const longDayFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});

/** Dengan tahun, untuk daftar yang bisa menyeberang tahun. */
export const formatLongDay = (iso: string) =>
  longDayFormat.format(new Date(iso));

const rupiahFormat = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export const formatRupiah = (amount: number) => rupiahFormat.format(amount);

/** Tanggal tanpa jam (YYYY-MM-DD), mis. tenggat tagihan. */
export const formatDate = (date: string) =>
  formatLongDay(`${date}T12:00:00+07:00`);

/** Tanggal hari ini di WIB, YYYY-MM-DD. */
export const todayInJakarta = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
