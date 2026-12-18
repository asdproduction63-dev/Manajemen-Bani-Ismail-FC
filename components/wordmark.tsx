/**
 * Nama klub sebagai teks, pengganti sementara sampai logo resmi tersedia.
 * Logo nanti cukup dipasang di sini supaya kepala dan kaki situs ikut berubah.
 */
export function Wordmark({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <span className="flex flex-col font-display leading-none">
      <span
        className={`text-xs font-semibold uppercase ${tone === "dark" ? "text-ondark" : "text-muted"}`}
      >
        Management
      </span>{" "}
      <span
        className={`text-2xl font-bold uppercase italic ${tone === "dark" ? "text-white" : "text-navy"}`}
      >
        Bani Ismail FC
      </span>
    </span>
  );
}
