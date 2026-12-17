import { eq, sql } from "drizzle-orm";

import {
  agendaColumns,
  toAgendaItem,
  type AgendaRow,
} from "@/lib/db/queries/agenda";
import type { Executor } from "@/lib/db/queries/executor";
import { agendaItems } from "@/lib/db/schema";
import type { AgendaItem } from "@/lib/types";

export type AgendaItemInput = Omit<AgendaItem, "id">;

export async function insertAgendaItem(
  db: Executor,
  input: AgendaItemInput,
  { createdBy, seasonId }: { createdBy: string; seasonId: number | null },
): Promise<AgendaItem> {
  const { rows } = await db.execute(sql`
    insert into ${agendaItems}
      (season_id, title, description, category, start_at, end_at, location, created_by)
    values (${seasonId}, ${input.title}, ${input.description}, ${input.category},
      ${input.startAt}, ${input.endAt}, ${input.location}, ${createdBy})
    returning ${agendaColumns}
  `);
  return toAgendaItem(rows[0] as AgendaRow);
}

/** null bila kegiatannya tidak ada. */
export async function updateAgendaItem(
  db: Executor,
  id: number,
  input: AgendaItemInput,
): Promise<AgendaItem | null> {
  const { rows } = await db.execute(sql`
    update ${agendaItems}
    set title = ${input.title}, description = ${input.description},
        category = ${input.category}, start_at = ${input.startAt},
        end_at = ${input.endAt}, location = ${input.location}, updated_at = now()
    where ${eq(agendaItems.id, id)}
    returning ${agendaColumns}
  `);
  return rows.length > 0 ? toAgendaItem(rows[0] as AgendaRow) : null;
}

/** false bila kegiatannya tidak ada. */
export async function deleteAgendaItem(db: Executor, id: number): Promise<boolean> {
  const { rows } = await db.execute(
    sql`delete from ${agendaItems} where ${eq(agendaItems.id, id)} returning ${agendaItems.id}`,
  );
  return rows.length > 0;
}
