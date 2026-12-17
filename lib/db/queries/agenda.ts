import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { agendaItems } from "@/lib/db/schema";
import type { AgendaCategory, AgendaItem } from "@/lib/types";

export type AgendaRow = {
  id: number;
  title: string;
  description: string | null;
  category: AgendaCategory;
  start_at: Date | string;
  end_at: Date | string | null;
  location: string | null;
};

export const agendaColumns = sql`
  ${agendaItems.id} as id, ${agendaItems.title} as title, ${agendaItems.description} as description,
  ${agendaItems.category} as category, ${agendaItems.startAt} as start_at,
  ${agendaItems.endAt} as end_at, ${agendaItems.location} as location`;

export function toAgendaItem(row: AgendaRow): AgendaItem {
  return {
    id: Number(row.id),
    title: row.title,
    description: row.description,
    category: row.category,
    startAt: new Date(row.start_at).toISOString(),
    endAt: row.end_at === null ? null : new Date(row.end_at).toISOString(),
    location: row.location,
  };
}

/** Semua kegiatan tambahan, urut waktu mulai. */
export async function queryAgendaItems(db: Executor): Promise<AgendaItem[]> {
  const { rows } = await db.execute(sql`
    select ${agendaColumns} from ${agendaItems}
    order by ${agendaItems.startAt} asc, ${agendaItems.id} asc
  `);
  return (rows as AgendaRow[]).map(toAgendaItem);
}
