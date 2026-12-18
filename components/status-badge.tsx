import { MATCH_STATUS_LABEL } from "@/lib/match-status";
import type { MatchStatus } from "@/lib/types";

const STYLE: Record<MatchStatus, string> = {
  scheduled: "border-2 border-navy text-navy",
  live: "border-2 border-accent bg-accent text-white",
  finished: "border-2 border-tint bg-tint text-navy",
  cancelled: "border-2 border-line text-muted",
};

/** Label status laga. `tone="dark"` untuk dipasang di atas latar biru tua. */
export function StatusBadge({
  status,
  tone = "light",
}: {
  status: MatchStatus;
  tone?: "light" | "dark";
}) {
  const style =
    tone === "dark"
      ? status === "live"
        ? "border-2 border-white bg-white text-navy"
        : "border-2 border-white/60 text-white"
      : STYLE[status];
  return (
    <span
      className={`inline-flex items-center rounded-[4px] px-2 py-0.5 text-xs font-semibold tracking-wide uppercase ${style}`}
    >
      {MATCH_STATUS_LABEL[status]}
    </span>
  );
}
