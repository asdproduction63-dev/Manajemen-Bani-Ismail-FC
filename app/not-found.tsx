import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-4xl font-bold text-navy">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 max-w-prose text-muted">
        Tim, pertandingan, atau tagihan ini tidak ada, atau sudah dihapus admin.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-[4px] bg-navy px-5 font-semibold text-white hover:underline active:opacity-80"
      >
        Buka klasemen dan jadwal
      </Link>
    </div>
  );
}
