"use client";

import { useEffect, useRef } from "react";

import type { SaveFailure } from "@/lib/admin-api";

/** Alasan simpanan gagal. Menerima fokus bila tidak ada isian yang bisa dituju. */
export function SaveError({ failure }: { failure: SaveFailure | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (failure && !failure.errors) ref.current?.focus();
  }, [failure]);

  if (!failure) return null;
  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="mt-4 w-full border-2 border-navy bg-tint p-4 font-semibold text-navy"
    >
      <p>{failure.error}</p>
      {failure.needsLogin ? (
        <p>
          <a
            href="/masuk"
            target="_blank"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Masuk lagi di tab baru
          </a>
          , lalu simpan ulang di sini.
        </p>
      ) : null}
    </div>
  );
}
