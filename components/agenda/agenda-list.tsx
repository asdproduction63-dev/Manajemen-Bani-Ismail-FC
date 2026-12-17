import { AgendaEntryRow } from "@/components/agenda/agenda-entry-row";
import type { AgendaGroup } from "@/lib/agenda";
import { formatDate } from "@/lib/format";

export function AgendaList({ groups }: { groups: AgendaGroup[] }) {
  return (
    <div className="space-y-12">
      {groups.map((group) => (
        <section key={group.label} aria-label={group.label}>
          <h2 className="font-display text-3xl leading-none font-bold text-navy sm:text-4xl">
            {group.label}
          </h2>
          <div className="mt-4 space-y-6">
            {group.days.map((day) => (
              <div key={day.date}>
                <h3 className="border-b-2 border-navy pb-2 font-semibold">
                  {formatDate(day.date)}
                </h3>
                <ul>
                  {day.entries.map((entry) => (
                    <AgendaEntryRow key={entry.key} entry={entry} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
