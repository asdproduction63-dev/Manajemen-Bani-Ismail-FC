"use client";

import { useId, type ComponentProps, type ReactNode } from "react";

const controlClass =
  "min-h-11 w-full rounded-[4px] border-2 border-muted bg-white px-3 py-2 text-base text-ink hover:border-navy aria-invalid:border-navy aria-invalid:bg-tint disabled:cursor-not-allowed disabled:border-line disabled:text-muted";

export function Field({
  name,
  label,
  hint,
  error,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  children: (
    props: Pick<
      ComponentProps<"input">,
      "id" | "name" | "className" | "aria-invalid" | "aria-describedby"
    >,
  ) => ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-catatan`;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      {children({
        id,
        name,
        className: controlClass,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error || hint ? noteId : undefined,
      })}
      {error ? (
        <p id={noteId} className="mt-1 text-sm font-semibold text-navy">
          Perlu diperbaiki: {error}
        </p>
      ) : hint ? (
        <p id={noteId} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
