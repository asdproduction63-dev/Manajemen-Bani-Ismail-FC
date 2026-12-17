"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-4xl font-bold text-navy">
        Data liga gagal dimuat
      </h1>
      <p className="mt-2 max-w-prose text-muted">
        Periksa koneksi internetmu, lalu muat ulang. Kalau masih gagal, kabari
        admin liga.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 min-h-11 rounded-[4px] bg-navy px-5 font-semibold text-white hover:bg-ink hover:underline active:opacity-80 disabled:opacity-50"
      >
        Muat ulang data
      </button>
    </div>
  );
}
