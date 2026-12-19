import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { PlayerDirectory } from "@/components/admin/player-directory";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { getDb } from "@/lib/db";
import { queryPlayerDirectory } from "@/lib/db/queries/player-directory";
import { queryTeams } from "@/lib/db/queries/teams";

export const metadata: Metadata = { title: "Semua pemain" };

async function PlayersAdminContent() {
  await requireAdminPage();
  await connection();
  const db = getDb();
  const [teams, players] = await Promise.all([
    queryTeams(db),
    queryPlayerDirectory(db),
  ]);
  return <PlayerDirectory teams={teams} initialPlayers={players} />;
}

export default function PlayersAdminPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense
        fallback={
          <div role="status">
            <p className="sr-only">Memuat pemain</p>
            <div aria-hidden="true" className="space-y-4">
              <div className="h-14 w-72 max-w-full bone" />
              <div className="h-16 bone" />
              <div className="h-16 bone" />
              <div className="h-16 bone" />
            </div>
          </div>
        }
      >
        <PlayersAdminContent />
      </Suspense>
    </div>
  );
}
