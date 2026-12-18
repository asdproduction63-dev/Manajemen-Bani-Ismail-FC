import Image from "next/image";

/**
 * Logo klub dan namanya, dipakai di kepala dan kaki situs. Gambarnya dibuat
 * oleh `scripts/buat-ikon.mts` dari file logo kiriman pengelola.
 */
export function Wordmark({ tone = "light" }: { tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  return (
    <span className="flex items-center gap-2.5">
      {/* Nama klub tertulis di sebelahnya, jadi logonya tidak perlu dibacakan. */}
      <Image
        src="/logo.png"
        alt=""
        width={56}
        height={56}
        loading={dark ? "lazy" : "eager"}
        className={dark ? "size-14" : "size-9 md:size-11"}
      />
      <span className="flex flex-col font-display leading-none">
        <span
          className={`text-xs font-semibold uppercase ${dark ? "text-ondark" : "text-muted"}`}
        >
          Management
        </span>{" "}
        <span
          className={`text-2xl font-bold uppercase italic ${dark ? "text-white" : "text-navy"}`}
        >
          Bani Ismail FC
        </span>
      </span>
    </span>
  );
}
