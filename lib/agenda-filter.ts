import type { AgendaKind } from "@/lib/agenda";

export const AGENDA_FILTER_OPTIONS: {
  kind: AgendaKind | null;
  label: string;
  empty: string;
}[] = [
  { kind: null, label: "Semua", empty: "Belum ada agenda." },
  {
    kind: "pertandingan",
    label: "Pertandingan",
    empty: "Belum ada pertandingan terjadwal.",
  },
  {
    kind: "tagihan",
    label: "Tagihan",
    empty: "Tidak ada tagihan yang akan jatuh tempo.",
  },
  {
    kind: "kegiatan",
    label: "Kegiatan",
    empty: "Belum ada kegiatan lain yang dijadwalkan.",
  },
];

/** Baca ?jenis= dari URL; nilai yang tidak dikenal dianggap "semua". */
export function parseAgendaFilter(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  return (
    AGENDA_FILTER_OPTIONS.find((option) => option.kind === raw) ??
    AGENDA_FILTER_OPTIONS[0]
  );
}

export const agendaFilterHref = (kind: AgendaKind | null) =>
  kind ? `/agenda?jenis=${kind}` : "/agenda";
