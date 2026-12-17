import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AgendaEntryRow } from "@/components/agenda/agenda-entry-row";
import type { AgendaEntry } from "@/lib/agenda";

const entry: AgendaEntry = {
  key: "laga-1",
  kind: "pertandingan",
  label: "Pertandingan",
  title: "Tim Putih lawan Tim Oren",
  date: "2026-12-20",
  time: "05.45",
  detail: "Namuja",
  href: "/pertandingan/1",
};

const render = (patch: Partial<AgendaEntry> = {}) =>
  renderToStaticMarkup(<AgendaEntryRow entry={{ ...entry, ...patch }} />);

describe("AgendaEntryRow", () => {
  it("menulis jenis sebagai teks dan menautkan ke detail", () => {
    const html = render();
    expect(html).toContain("Pertandingan");
    expect(html).toContain('href="/pertandingan/1"');
  });

  it("kegiatan tanpa halaman detail tidak menjadi link", () => {
    expect(
      render({ kind: "kegiatan", label: "Latihan", href: null }),
    ).not.toContain("<a");
  });

  it("entri tanpa jam ditulis seharian", () => {
    expect(render({ time: null })).toContain("Seharian");
  });

  it("memberi warna berbeda untuk tiap jenis", () => {
    const badge = (kind: AgendaEntry["kind"]) =>
      render({ kind }).match(/class="(inline-flex[^"]*)"/)?.[1];
    const styles = (["pertandingan", "tagihan", "kegiatan"] as const).map(
      badge,
    );
    expect(styles).not.toContain(undefined);
    expect(new Set(styles).size).toBe(3);
  });
});
