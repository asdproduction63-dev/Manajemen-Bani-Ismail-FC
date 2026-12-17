import { expect, it } from "vitest";

import { agendaItems } from "@/lib/db/schema";
import { createTestDb } from "@/lib/db/testing";

it("agenda_items menolak waktu selesai yang tidak setelah waktu mulai", async () => {
  const db = await createTestDb();
  const startAt = new Date("2026-12-19T06:00:00+07:00");
  const add = (endAt: Date | null) =>
    db
      .insert(agendaItems)
      .values({ title: "Latihan", category: "training", startAt, endAt });

  await add(null);
  await add(new Date("2026-12-19T08:00:00+07:00"));
  await expect(add(startAt)).rejects.toThrow();
  expect(await db.select().from(agendaItems)).toHaveLength(2);
});
