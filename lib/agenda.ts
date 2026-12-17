import { isActiveBill, shareRange } from "@/lib/bills";
import { formatRupiah, formatTime, todayInJakarta } from "@/lib/format";
import type { AgendaCategory, AgendaItem, Bill, Match } from "@/lib/types";

export type AgendaKind = "pertandingan" | "tagihan" | "kegiatan";

export type AgendaEntry = {
  key: string;
  kind: AgendaKind;
  /** Label penanda, mis. "Pertandingan" atau "Latihan". */
  label: string;
  title: string;
  /** Tanggal di WIB, YYYY-MM-DD. */
  date: string;
  /** Jam siap tampil; null untuk entri seharian, mis. tenggat tagihan. */
  time: string | null;
  detail: string | null;
  href: string | null;
};

export const CATEGORY_LABEL: Record<AgendaCategory, string> = {
  training: "Latihan",
  meeting: "Kumpul tim",
  event: "Acara",
  other: "Kegiatan",
};

const jakartaDate = (iso: string) => todayInJakarta(new Date(iso));

function fromMatch(match: Match): AgendaEntry {
  return {
    key: `laga-${match.id}`,
    kind: "pertandingan",
    label: match.status === "live" ? "Live" : "Pertandingan",
    title: `${match.homeTeam.name} lawan ${match.awayTeam.name}`,
    date: jakartaDate(match.matchDate),
    time: formatTime(match.matchDate),
    detail: match.venue,
    href: `/pertandingan/${match.id}`,
  };
}

function fromBill(bill: Bill & { dueDate: string }): AgendaEntry {
  const range = shareRange(bill.shares);
  const unit = bill.splitMethod === "per_team" ? "tim" : "orang";
  return {
    key: `tagihan-${bill.id}`,
    kind: "tagihan",
    label: "Tagihan",
    title: bill.title,
    date: bill.dueDate,
    time: null,
    detail:
      range && range.min === range.max
        ? `Batas bayar, ${formatRupiah(range.min)} per ${unit}`
        : "Batas bayar",
    href: `/patungan/${bill.id}`,
  };
}

function fromItem(item: AgendaItem): AgendaEntry {
  // Jam selesai hanya ditulis bila kegiatannya berakhir di hari yang sama.
  const sameDay =
    item.endAt && jakartaDate(item.endAt) === jakartaDate(item.startAt);
  return {
    key: `kegiatan-${item.id}`,
    kind: "kegiatan",
    label: CATEGORY_LABEL[item.category],
    title: item.title,
    date: jakartaDate(item.startAt),
    time:
      formatTime(item.startAt) +
      (sameDay ? ` sampai ${formatTime(item.endAt!)}` : ""),
    detail:
      [item.location, item.description].filter(Boolean).join(". ") || null,
    href: null,
  };
}

/**
 * Gabungan laga, tenggat tagihan yang masih aktif, dan kegiatan admin, mulai
 * hari ini, urut waktu. Entri tanpa jam tampil paling atas di tanggalnya.
 */
export function buildAgenda(
  sources: { matches: Match[]; bills: Bill[]; items: AgendaItem[] },
  today: string,
): AgendaEntry[] {
  const bills = sources.bills.filter(
    (bill): bill is Bill & { dueDate: string } =>
      bill.dueDate !== null && isActiveBill(bill),
  );
  return [
    ...sources.matches
      .filter(({ status }) => status === "scheduled" || status === "live")
      .map(fromMatch),
    ...bills.map(fromBill),
    ...sources.items.map(fromItem),
  ]
    .filter((entry) => entry.date >= today)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.time ?? "").localeCompare(b.time ?? "") ||
        a.key.localeCompare(b.key),
    );
}

export type AgendaGroup = {
  label: string;
  days: { date: string; entries: AgendaEntry[] }[];
};

/** Hari Minggu penutup pekan berjalan (pekan mulai Senin). */
function endOfWeek(today: string) {
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + ((7 - date.getUTCDay()) % 7));
  return date.toISOString().slice(0, 10);
}

/** Hari Ini, Minggu Ini, Bulan Ini, Akan Datang; tiap entri masuk satu kelompok. */
export function groupAgenda(
  entries: AgendaEntry[],
  today: string,
): AgendaGroup[] {
  const sunday = endOfWeek(today);
  const labelFor = (date: string) => {
    if (date === today) return "Hari ini";
    if (date <= sunday) return "Minggu ini";
    if (date.slice(0, 7) === today.slice(0, 7)) return "Bulan ini";
    return "Akan datang";
  };

  const groups: AgendaGroup[] = [];
  for (const entry of entries) {
    const label = labelFor(entry.date);
    let group = groups.at(-1);
    if (group?.label !== label) {
      group = { label, days: [] };
      groups.push(group);
    }
    const day = group.days.at(-1);
    if (day?.date === entry.date) day.entries.push(entry);
    else group.days.push({ date: entry.date, entries: [entry] });
  }
  return groups;
}
