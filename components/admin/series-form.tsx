"use client";

import { useState, type ReactNode } from "react";

import { Field } from "@/components/admin/field";
import { SaveActions } from "@/components/admin/save-actions";
import { secondaryButton } from "@/components/admin/styles";
import { useAdminForm } from "@/components/admin/use-admin-form";
import type { SaveResult } from "@/lib/admin-api";
import type { SeriesInfo } from "@/lib/series";
import {
  parseSeriesForm,
  toSeriesFormValues,
  type SeriesFormField,
  type SeriesFormValues,
} from "@/lib/series-form";

export function SeriesForm({
  series,
  onSave,
  onCancel,
}: {
  /** null untuk series baru. */
  series: SeriesInfo | null;
  onSave: (values: SeriesFormValues) => Promise<SaveResult>;
  onCancel: () => void;
}) {
  const initial = toSeriesFormValues(series);
  const { errors, formProps, actionProps } = useAdminForm({
    initial,
    parse: parseSeriesForm,
    onSave,
    onCancel,
  });

  const [locating, setLocating] = useState(false);
  const [locateNote, setLocateNote] = useState("");

  /** Saat admin berdiri di lapangan, titiknya diambil dari lokasi HP. */
  function fillVenuePoint(button: HTMLButtonElement) {
    const field = button.form?.elements.namedItem("venuePoint");
    if (!(field instanceof HTMLInputElement)) return;
    if (!("geolocation" in navigator)) {
      setLocateNote("Perangkat ini tidak bisa membaca lokasi.");
      return;
    }
    setLocating(true);
    setLocateNote("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        field.value = `${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`;
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.focus();
        setLocating(false);
        setLocateNote("Titik terisi dari lokasi HP. Simpan untuk memakainya.");
      },
      () => {
        setLocating(false);
        setLocateNote(
          "Lokasi tidak bisa dibaca. Izinkan akses lokasi, atau tempel koordinat.",
        );
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  const input = (
    name: SeriesFormField,
    label: string,
    type: "text" | "date" | "time" | "url" | "tel",
    hint?: string,
    extra?: { autoFocus?: boolean; inputMode?: "numeric" },
  ): ReactNode => (
    <Field name={name} label={label} hint={hint} error={errors[name]}>
      {(props) => (
        <input {...props} {...extra} type={type} defaultValue={initial[name]} />
      )}
    </Field>
  );

  const area = (name: SeriesFormField, label: string, hint: string) => (
    <div className="sm:col-span-2">
      <Field name={name} label={label} hint={hint} error={errors[name]}>
        {(props) => (
          <textarea {...props} rows={6} defaultValue={initial[name]} />
        )}
      </Field>
    </div>
  );

  return (
    <form
      {...formProps}
      aria-labelledby="judul-form-series"
      className="border-y-2 border-navy py-6"
    >
      <h2 id="judul-form-series" className="mb-5 title-section">
        {series ? `Ubah info ${series.title}` : "Info series baru"}
      </h2>
      <div className="grid gap-5 sm:grid-cols-2">
        {input("title", "Nama series", "text", "Mis. Series 3.", {
          autoFocus: true,
        })}
        {input("playDate", "Tanggal main", "date")}
        {input(
          "startTime",
          "Jam mulai sewa lapangan",
          "time",
          "Jam dalam WIB.",
        )}
        {input(
          "endTime",
          "Jam selesai (boleh kosong)",
          "time",
          "Jam dalam WIB.",
        )}
        {input("venue", "Lokasi (boleh kosong)", "text")}
        {input("venueAddress", "Alamat lapangan (boleh kosong)", "text")}
        <div>
          {input(
            "venuePoint",
            "Titik lapangan (boleh kosong)",
            "text",
            "Koordinat dari Google Maps (tekan lama pada titik), mis. -6.312345, 106.678901. Dipakai untuk peta dan jarak.",
          )}
          <button
            type="button"
            disabled={locating}
            onClick={(event) => fillVenuePoint(event.currentTarget)}
            className={`${secondaryButton} mt-2`}
          >
            {locating ? "Membaca lokasi..." : "Pakai lokasi saya sekarang"}
          </button>
          {locateNote ? (
            <p role="status" className="mt-1 text-sm font-semibold text-navy">
              {locateNote}
            </p>
          ) : null}
        </div>
        {input(
          "mapsUrl",
          "Link Google Maps (boleh kosong)",
          "url",
          "Tempel link lengkap dari Google Maps.",
        )}
        {input(
          "feePlayer",
          "HTM pemain (boleh kosong)",
          "text",
          "Rupiah, mis. 50000.",
          {
            inputMode: "numeric",
          },
        )}
        {input(
          "feeKeeper",
          "HTM kiper (boleh kosong)",
          "text",
          "Rupiah, mis. 35000.",
          {
            inputMode: "numeric",
          },
        )}
        {input("contactName", "Penerima bukti transfer (boleh kosong)", "text")}
        {input(
          "contactWhatsapp",
          "Nomor WhatsApp penerima (boleh kosong)",
          "tel",
          "Tampil sebagai tombol WhatsApp di halaman Jadwal.",
        )}
        {area(
          "paymentInfo",
          "Cara bayar HTM (boleh kosong)",
          "Mis. bank, nomor rekening, atas nama, atau bayar di lapangan. Tampil untuk umum.",
        )}
        {area(
          "notes",
          "Catatan (boleh kosong)",
          "Aturan daftar, batas tarik nama, dan adab olahraga. Baris baru tetap tampil.",
        )}
      </div>
      <SaveActions
        {...actionProps}
        label={series ? "Simpan perubahan" : "Tambah series"}
      />
    </form>
  );
}
