import Link from "next/link";

import type { AgendaKind } from "@/lib/agenda";
import { AGENDA_FILTER_OPTIONS, agendaFilterHref } from "@/lib/agenda-filter";

export function AgendaFilter({ active }: { active: AgendaKind | null }) {
  return (
    <nav aria-label="Filter jenis agenda" className="mb-8">
      <ul className="flex flex-wrap gap-2">
        {AGENDA_FILTER_OPTIONS.map(({ kind, label }) => (
          <li key={label}>
            <Link
              href={agendaFilterHref(kind)}
              scroll={false}
              aria-current={kind === active ? "true" : undefined}
              className={`inline-flex min-h-11 items-center rounded-[4px] border-2 px-3 font-semibold active:opacity-70 ${
                kind === active
                  ? "border-navy bg-navy text-white"
                  : "border-line bg-white text-navy hover:border-navy"
              }`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
