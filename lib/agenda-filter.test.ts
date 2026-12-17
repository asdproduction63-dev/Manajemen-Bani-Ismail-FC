import { describe, expect, it } from "vitest";

import { agendaFilterHref, parseAgendaFilter } from "@/lib/agenda-filter";

describe("parseAgendaFilter", () => {
  it("membaca jenis yang dikenal", () => {
    expect(parseAgendaFilter("tagihan").kind).toBe("tagihan");
    expect(parseAgendaFilter(["kegiatan", "tagihan"]).kind).toBe("kegiatan");
  });

  it("kembali ke semua untuk nilai kosong atau asing", () => {
    for (const value of [undefined, "", "asing", []]) {
      expect(parseAgendaFilter(value).kind).toBeNull();
    }
  });
});

describe("agendaFilterHref", () => {
  it("tidak menulis nilai bawaan", () => {
    expect(agendaFilterHref(null)).toBe("/agenda");
    expect(agendaFilterHref("tagihan")).toBe("/agenda?jenis=tagihan");
  });
});
