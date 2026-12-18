import { PageSkeleton } from "@/components/page-skeleton";

/** Tampil seketika saat pindah ke halaman yang isinya belum siap. */
export default function Loading() {
  return <PageSkeleton label="Memuat halaman" />;
}
