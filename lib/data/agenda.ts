import { cacheLife, cacheTag } from "next/cache";

import { buildAgenda, type AgendaEntry } from "@/lib/agenda";
import { AGENDA_TAG } from "@/lib/cache-tags";
import { getBills } from "@/lib/data/bills";
import { getFixtures } from "@/lib/data/fixtures";
import { getDb } from "@/lib/db";
import { queryAgendaItems } from "@/lib/db/queries/agenda";
import { DEFAULT_FIXTURE_FILTER } from "@/lib/fixture-filter";
import type { AgendaItem } from "@/lib/types";

/** Semua kegiatan tambahan, termasuk yang sudah lewat. */
export async function getAgendaItems(): Promise<AgendaItem[]> {
  "use cache";
  cacheTag(AGENDA_TAG);
  cacheLife("minutes");

  return queryAgendaItems(getDb());
}

/** Agenda mulai `today` (YYYY-MM-DD, WIB), urut waktu. */
export async function getAgenda(today: string): Promise<AgendaEntry[]> {
  const [fixtures, bills, items] = await Promise.all([
    getFixtures(DEFAULT_FIXTURE_FILTER),
    getBills(),
    getAgendaItems(),
  ]);
  return buildAgenda({ matches: fixtures?.matches ?? [], bills, items }, today);
}
