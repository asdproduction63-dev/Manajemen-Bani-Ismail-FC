"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";

import { SaveError } from "@/components/admin/save-error";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { useSave } from "@/components/admin/use-save";
import { sendAdmin, type SaveResult } from "@/lib/admin-api";
import type { MemberAccount } from "@/lib/db/mutations/accounts";
import type { ClaimablePlayer } from "@/lib/db/queries/members";
import { formatShortDay } from "@/lib/format";
import { PASSWORD_MIN } from "@/lib/member-form";

const controlClass =
  "min-h-11 w-full rounded-[4px] border-2 border-muted bg-white px-3 py-2 text-base text-ink hover:border-navy aria-invalid:border-navy aria-invalid:bg-tint";

type Panel = "pemain" | "sandi" | "hapus" | null;

function AccountRow({
  account,
  players,
  onDone,
}: {
  account: MemberAccount;
  /** Pemain yang belum diakui akun lain, ditambah pemain akun ini sendiri. */
  players: ClaimablePlayer[];
  onDone: (message: string) => void;
}) {
  const baseId = useId();
  const [panel, setPanel] = useState<Panel>(null);
  const [playerId, setPlayerId] = useState(String(account.playerId ?? ""));
  const [password, setPassword] = useState("");
  const { isSaving, failure, run, clear } = useSave();
  const teams = [...new Set(players.map((player) => player.teamName))];
  const isAdmin = account.role === "admin";

  function open(next: Panel) {
    clear();
    setPanel(next === panel ? null : next);
  }

  async function savePlayer(): Promise<SaveResult> {
    const result = await sendAdmin("PUT", `akun/${account.id}`, { playerId });
    if (!result.ok) return result.failure;
    setPanel(null);
    onDone(`Akun ${account.username} disimpan.`);
    return null;
  }

  async function savePassword(): Promise<SaveResult> {
    const result = await sendAdmin("PUT", `akun/${account.id}/sandi`, {
      password,
    });
    if (!result.ok) return result.failure;
    setPassword("");
    setPanel(null);
    onDone(
      `Kata sandi ${account.username} diganti. Sampaikan kata sandi baru langsung ke pemainnya.`,
    );
    return null;
  }

  async function remove(): Promise<SaveResult> {
    const result = await sendAdmin("DELETE", `akun/${account.id}`);
    if (!result.ok) return result.failure;
    onDone(`Akun ${account.username} dihapus.`);
    return null;
  }

  return (
    <li className="border-b border-line py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-semibold break-words">
            {account.name}{" "}
            <span className="font-normal text-muted">@{account.username}</span>
            {isAdmin ? (
              <span className="ml-2 inline-flex rounded-[4px] border-2 border-navy px-1.5 text-sm text-navy">
                Admin
              </span>
            ) : null}
          </p>
          <p className="text-sm text-muted">
            {account.playerName
              ? `Pemain ${account.playerName}${account.teamName ? `, ${account.teamName}` : ""}`
              : "Belum tersambung ke pemain"}
            . Dibuat {formatShortDay(account.createdAt)}.
            {account.signups > 0
              ? ` ${account.signups} kali daftar series.`
              : ""}
          </p>
        </div>
        {isAdmin ? null : (
          <div className="flex shrink-0 flex-wrap gap-2">
            {(
              [
                ["pemain", "Sambungkan pemain"],
                ["sandi", "Ganti kata sandi"],
                ["hapus", "Hapus"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-expanded={panel === key}
                aria-label={`${label} untuk ${account.username}`}
                onClick={() => open(key)}
                className={secondaryButton}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {panel === "pemain" ? (
        <form
          className="mt-3 flex flex-col gap-3 bg-tint p-4 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            run(savePlayer);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setPanel(null);
          }}
        >
          <div className="sm:w-72">
            <label
              htmlFor={`${baseId}-pemain`}
              className="mb-1 block font-semibold"
            >
              Pemain
            </label>
            <select
              id={`${baseId}-pemain`}
              autoFocus
              value={playerId}
              onChange={(event) => setPlayerId(event.target.value)}
              className={controlClass}
            >
              <option value="">Tidak tersambung</option>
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
          </div>
          <button type="submit" disabled={isSaving} className={primaryButton}>
            {isSaving ? "Menyimpan..." : "Simpan"}
          </button>
        </form>
      ) : null}

      {panel === "sandi" ? (
        <form
          className="mt-3 flex flex-col gap-3 bg-tint p-4 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            run(savePassword);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setPanel(null);
          }}
        >
          <div className="sm:w-72">
            <label
              htmlFor={`${baseId}-sandi`}
              className="mb-1 block font-semibold"
            >
              Kata sandi baru
            </label>
            <input
              id={`${baseId}-sandi`}
              autoFocus
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-describedby={`${baseId}-sandi-catatan`}
              className={controlClass}
            />
            <p
              id={`${baseId}-sandi-catatan`}
              className="mt-1 text-sm text-muted"
            >
              Minimal {PASSWORD_MIN} karakter. Pemain keluar dari semua
              perangkat.
            </p>
          </div>
          <button
            type="submit"
            disabled={isSaving || password.length < PASSWORD_MIN}
            className={`${primaryButton} disabled:cursor-not-allowed`}
          >
            {isSaving ? "Menyimpan..." : "Ganti kata sandi"}
          </button>
        </form>
      ) : null}

      {panel === "hapus" ? (
        <div
          role="group"
          aria-label={`Hapus akun ${account.username}?`}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !isSaving) setPanel(null);
          }}
          className="mt-3 flex flex-wrap items-center gap-3 bg-tint p-4"
        >
          <span className="w-full font-semibold">
            Hapus akun {account.username}? Pendaftarannya di series ikut
            terhapus. Data pemain, gol, dan assist tetap ada.
          </span>
          <button
            type="button"
            autoFocus
            disabled={isSaving}
            onClick={() => setPanel(null)}
            className={secondaryButton}
          >
            Tidak
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => run(remove)}
            className={primaryButton}
          >
            {isSaving ? "Menghapus..." : "Ya, hapus akun"}
          </button>
        </div>
      ) : null}
      <SaveError failure={failure} />
    </li>
  );
}

export function AccountManager({
  accounts,
  players,
}: {
  accounts: MemberAccount[];
  /** Semua pemain beserta id akun yang mengakuinya. */
  players: (ClaimablePlayer & { ownerId: string | null })[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const statusRef = useRef<HTMLParagraphElement>(null);
  const term = search.trim().toLowerCase();
  const shown = accounts.filter(
    (account) =>
      !term ||
      account.name.toLowerCase().includes(term) ||
      account.username.includes(term) ||
      (account.playerName ?? "").toLowerCase().includes(term),
  );
  const members = accounts.filter((account) => account.role === "member");

  function done(text: string) {
    setMessage(text);
    router.refresh();
    statusRef.current?.focus();
  }

  return (
    <>
      <h1 className="title-page">Akun pemain</h1>
      <p className="mt-2 max-w-prose text-lg text-muted">
        {members.length} akun pemain. Sambungkan akun ke nama pemain yang benar,
        ganti kata sandi yang lupa, atau hapus akun yang tidak dikenal.
      </p>
      <div className="mt-6 max-w-sm">
        <label htmlFor="cari-akun" className="mb-1 block font-semibold">
          Cari akun
        </label>
        <input
          id="cari-akun"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className={controlClass}
        />
      </div>
      <p
        ref={statusRef}
        tabIndex={-1}
        role="status"
        className="my-4 min-h-6 font-semibold text-navy outline-none"
      >
        {message}
      </p>
      {shown.length > 0 ? (
        <ul className="border-t-2 border-navy">
          {shown.map((account) => (
            <AccountRow
              key={account.id}
              account={account}
              players={players.filter(
                (player) =>
                  player.ownerId === null || player.ownerId === account.id,
              )}
              onDone={done}
            />
          ))}
        </ul>
      ) : (
        <div className="border-y border-line py-6">
          <p className="font-semibold">
            {accounts.length === 0
              ? "Belum ada akun."
              : "Tidak ada akun yang cocok."}
          </p>
          <p className="mt-1 text-muted">
            {accounts.length === 0
              ? "Pemain membuat akun sendiri lewat halaman Daftar akun pemain."
              : "Ubah kata pencarian."}
          </p>
        </div>
      )}
    </>
  );
}
