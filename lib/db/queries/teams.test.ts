import { describe, expect, it } from "vitest";

import { queryTeams } from "@/lib/db/queries/teams";
import { addTeams, createTestDb } from "@/lib/db/testing";

describe("queryTeams", () => {
  it("mengembalikan semua tim urut nama", async () => {
    const db = await createTestDb();
    await addTeams(db, ["Putih", "Biru", "Oren"]);
    expect((await queryTeams(db)).map((team) => team.name)).toEqual(["Biru", "Oren", "Putih"]);
  });
});
