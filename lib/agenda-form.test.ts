import { describe, expect, it } from "vitest";

import {
  parseAgendaForm,
  toFormValues,
  type AgendaFormValues,
} from "@/lib/agenda-form";
import { toLocalInput } from "@/lib/local-time";

const valid: AgendaFormValues = {
  title: " Latihan Sabtu ",
  category: "training",
  startAt: "2026-12-19T06:00",
  endAt: "2026-12-19T08:00",
  location: "",
  description: "",
};
const errorsFor = (patch: Partial<AgendaFormValues>) => {
  const result = parseAgendaForm({ ...valid, ...patch });
  return result.ok ? {} : result.errors;
};

describe("parseAgendaForm", () => {
  it("merapikan isi dan membaca waktu sebagai WIB", () => {
    expect(parseAgendaForm(valid)).toEqual({
      ok: true,
      data: {
        title: "Latihan Sabtu",
        category: "training",
        startAt: "2026-12-19T06:00:00+07:00",
        endAt: "2026-12-19T08:00:00+07:00",
        location: null,
        description: null,
      },
    });
  });

  it("waktu selesai boleh kosong", () => {
    expect(errorsFor({ endAt: "" })).toEqual({});
  });

  it("menolak isian wajib yang kosong", () => {
    expect(Object.keys(errorsFor({ title: "  ", startAt: "" }))).toEqual([
      "title",
      "startAt",
    ]);
  });

  it("menolak waktu selesai yang tidak setelah waktu mulai", () => {
    expect(errorsFor({ endAt: "2026-12-19T06:00" })).toHaveProperty("endAt");
    expect(errorsFor({ endAt: "2026-12-18T23:00" })).toHaveProperty("endAt");
  });

  it("menolak jenis asing, tanggal mustahil, dan teks terlalu panjang", () => {
    expect(errorsFor({ category: "toString" })).toHaveProperty("category");
    expect(errorsFor({ startAt: "2026-02-31T06:00" })).toHaveProperty(
      "startAt",
    );
    expect(errorsFor({ title: "a".repeat(101) })).toHaveProperty("title");
  });
});

describe("toFormValues", () => {
  it("bolak-balik tanpa mengubah waktu", () => {
    const result = parseAgendaForm(valid);
    if (!result.ok) throw new Error("harus valid");
    const values = toFormValues({ id: 1, ...result.data });
    expect(values.startAt).toBe(valid.startAt);
    expect(values.endAt).toBe(valid.endAt);
  });

  it("menampilkan waktu UTC sebagai WIB", () => {
    expect(toLocalInput("2026-12-19T22:45:00Z")).toBe("2026-12-20T05:45");
  });
});
