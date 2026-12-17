"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition, type FormEvent } from "react";

import {
  DEFAULT_FIXTURE_FILTER,
  FIXTURE_STATUS_OPTIONS,
  fixtureFilterHref,
  parseFixtureFilter,
  type FixtureFilter,
} from "@/lib/fixture-filter";
import type { Team } from "@/lib/types";

const selectClass =
  "min-h-11 w-full rounded-[4px] border-2 border-line bg-white px-3 font-medium text-ink hover:border-muted";

/**
 * Filter tim dan status. Tanpa JavaScript form dikirim biasa (GET /jadwal);
 * dengan JavaScript, filter langsung berlaku saat pilihan diganti.
 */
export function FixtureFilters({
  teams,
  filter,
}: {
  teams: Team[];
  filter: FixtureFilter;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isFiltered =
    filter.teamId !== DEFAULT_FIXTURE_FILTER.teamId ||
    filter.status !== DEFAULT_FIXTURE_FILTER.status;

  function apply(form: HTMLFormElement) {
    const data = new FormData(form);
    const next = parseFixtureFilter({
      tim: String(data.get("tim") ?? ""),
      status: String(data.get("status") ?? ""),
    });
    startTransition(() => {
      router.push(fixtureFilterHref(next), { scroll: false });
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply(event.currentTarget);
  }

  return (
    <form
      // Kunci baru setiap URL berubah, supaya pilihan mengikuti tombol kembali.
      key={fixtureFilterHref(filter)}
      action="/jadwal"
      method="get"
      onSubmit={onSubmit}
      aria-label="Filter jadwal"
      className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
    >
      <label className="grid min-w-0 gap-1">
        <span className="text-sm font-semibold">Tim</span>
        <select
          name="tim"
          defaultValue={filter.teamId ?? ""}
          onChange={(event) => apply(event.currentTarget.form!)}
          className={selectClass}
        >
          <option value="">Semua tim</option>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid min-w-0 gap-1">
        <span className="text-sm font-semibold">Status</span>
        <select
          name="status"
          defaultValue={filter.status}
          onChange={(event) => apply(event.currentTarget.form!)}
          className={selectClass}
        >
          {FIXTURE_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {/* Tanpa isi yang terlihat, baris ini setinggi nol dan tidak memakan tempat di HP. */}
      <div className="col-span-2 flex flex-wrap items-center gap-x-4 sm:col-span-1 sm:min-h-11">
        {/* Untuk pengguna tanpa JavaScript; dengan JavaScript filter berlaku saat dipilih. */}
        <button
          type="submit"
          className="sr-only rounded-[4px] bg-navy font-semibold text-white focus:not-sr-only focus:inline-flex focus:min-h-11 focus:px-4 focus:items-center"
        >
          Terapkan
        </button>
        {isFiltered ? (
          <Link
            href="/jadwal"
            scroll={false}
            className="inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
          >
            Hapus filter
          </Link>
        ) : null}
        <span role="status" className="text-sm text-muted">
          {isPending ? "Memuat…" : ""}
        </span>
      </div>
    </form>
  );
}
