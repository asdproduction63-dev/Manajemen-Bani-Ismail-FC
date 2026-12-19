"use client";

import { useActionState, useRef, useState } from "react";

import {
  ikutSeries,
  pilihPemain,
  simpanRumah,
  tarikNama,
  type ActionState,
} from "@/app/pemain/actions";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import type { ClaimablePlayer } from "@/lib/db/queries/members";

const controlClass =
  "min-h-11 w-full rounded-[4px] border-2 border-muted bg-white px-3 py-2 text-base text-ink hover:border-navy aria-invalid:border-navy aria-invalid:bg-tint";

function Feedback({ state }: { state: ActionState }) {
  return (
    <div role="status" className="mt-3 font-semibold text-navy empty:hidden">
      {state.error ? <p className="bg-tint p-3">{state.error}</p> : null}
      {state.done ? <p>{state.done}</p> : null}
    </div>
  );
}

/** Tombol ikut atau tarik nama untuk satu series. */
export function SignupToggle({
  seriesId,
  joined,
  canJoin,
  canLeave,
}: {
  seriesId: number;
  joined: boolean;
  canJoin: boolean;
  canLeave: boolean;
}) {
  const [joinState, join, joining] = useActionState(ikutSeries, {});
  const [leaveState, leave, leaving] = useActionState(tarikNama, {});
  // Setelah ikut, tombolnya berganti menjadi tarik nama; pesan aksi terakhir tetap tampil.
  const shown = joined
    ? leaveState.error
      ? leaveState
      : joinState
    : joinState.error
      ? joinState
      : leaveState;
  return (
    <div className="mt-4">
      {joined ? (
        <form action={leave}>
          <input type="hidden" name="seriesId" value={seriesId} />
          <button
            type="submit"
            disabled={leaving || !canLeave}
            className={`${secondaryButton} disabled:cursor-not-allowed`}
          >
            {leaving ? "Menarik nama..." : "Tarik nama dari daftar"}
          </button>
        </form>
      ) : (
        <form action={join}>
          <input type="hidden" name="seriesId" value={seriesId} />
          <button
            type="submit"
            disabled={joining || !canJoin}
            className={`${primaryButton} disabled:cursor-not-allowed`}
          >
            {joining ? "Mendaftarkan..." : "Ikut series ini"}
          </button>
        </form>
      )}
      <Feedback state={shown} />
    </div>
  );
}

/** Titik rumah: tempel koordinat atau ambil dari lokasi HP saat ini. */
export function HomeForm({ initial }: { initial: string }) {
  const [state, action, saving] = useActionState(simpanRumah, {});
  const [value, setValue] = useState(initial);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function useMyLocation() {
    setLocateError("");
    if (!("geolocation" in navigator)) {
      setLocateError(
        "Perangkat ini tidak bisa membaca lokasi. Tempel koordinat saja.",
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setValue(
          `${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`,
        );
        setLocating(false);
        inputRef.current?.focus();
      },
      () => {
        setLocateError(
          "Lokasi tidak bisa dibaca. Izinkan akses lokasi di browser, atau tempel koordinat.",
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  return (
    <form action={action} noValidate className="mt-3">
      <label htmlFor="titik-rumah" className="mb-1 block font-semibold">
        Titik rumah
      </label>
      <input
        ref={inputRef}
        id="titik-rumah"
        name="home"
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-invalid={state.error ? true : undefined}
        aria-describedby="titik-rumah-catatan"
        placeholder="-6.312345, 106.678901"
        className={controlClass}
      />
      <p id="titik-rumah-catatan" className="mt-1 text-sm text-muted">
        Di Google Maps, tekan lama titik rumahmu lalu salin angka koordinatnya.
        Atau saat sedang di rumah, pakai tombol lokasi saya. Hanya kamu yang
        bisa melihat titik ini. Kosongkan lalu simpan untuk menghapusnya.
      </p>
      {locateError ? (
        <p className="mt-2 font-semibold text-navy">{locateError}</p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="submit" disabled={saving} className={primaryButton}>
          {saving ? "Menyimpan..." : "Simpan titik rumah"}
        </button>
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className={secondaryButton}
        >
          {locating ? "Membaca lokasi..." : "Pakai lokasi saya sekarang"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

/** Menyambungkan akun dengan nama di daftar pemain. */
export function ClaimForm({
  players,
  current,
}: {
  players: ClaimablePlayer[];
  current: number | null;
}) {
  const [state, action, saving] = useActionState(pilihPemain, {});
  const teams = [...new Set(players.map((player) => player.teamName))];
  return (
    <form action={action} className="mt-3">
      <label htmlFor="nama-pemain" className="mb-1 block font-semibold">
        Nama kamu di daftar pemain
      </label>
      <select
        id="nama-pemain"
        name="playerId"
        defaultValue={current ?? ""}
        className={controlClass}
      >
        <option value="">Belum ada di daftar</option>
        {teams.map((team) => (
          <optgroup key={team} label={team}>
            {players
              .filter((player) => player.teamName === team)
              .map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
      <button
        type="submit"
        disabled={saving}
        className={`${secondaryButton} mt-3`}
      >
        {saving ? "Menyimpan..." : "Simpan nama"}
      </button>
      <Feedback state={state} />
    </form>
  );
}
