"use client";

import { useFormStatus } from "react-dom";

export function LogoutButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-11 px-1.5 text-sm font-semibold underline underline-offset-4 hover:text-ondark active:opacity-70 disabled:opacity-70 sm:px-3 sm:text-base"
    >
      {pending ? "Keluar..." : "Keluar"}
    </button>
  );
}
