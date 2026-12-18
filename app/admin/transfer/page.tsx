import type { Metadata } from "next";
import { Suspense } from "react";

import { TransferManager } from "@/components/admin/transfer-manager";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { getTransferBoard } from "@/lib/data/transfers";
import { getDb } from "@/lib/db";
import { queryTransferWindow } from "@/lib/db/queries/transfers";

export const metadata: Metadata = { title: "Bursa transfer" };

async function TransferContent() {
  await requireAdminPage();
  // Keadaan bursa bergantung pada jam sekarang, jadi tidak ikut di-cache.
  const [board, window] = await Promise.all([
    getTransferBoard(),
    queryTransferWindow(getDb(), new Date()),
  ]);

  if (!board) {
    return (
      <div className="border-y border-line py-6">
        <p className="font-semibold">Belum ada musim aktif.</p>
        <p className="mt-1 text-muted">
          Bursa transfer bisa diatur setelah ada musim yang aktif.
        </p>
      </div>
    );
  }

  return (
    <TransferManager
      seasonName={board.season.name}
      initialLimit={board.season.squadLimit}
      teams={board.teams}
      initialPlayers={board.players}
      initialTransfers={board.transfers}
      window={window}
    />
  );
}

export default function TransferAdminPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense
        fallback={
          <div role="status">
            <p className="sr-only">Memuat bursa transfer</p>
            <div aria-hidden="true" className="space-y-4">
              <div className="h-14 w-72 max-w-full bone" />
              <div className="h-20 bone" />
              <div className="h-11 bone" />
              <div className="h-11 bone" />
            </div>
          </div>
        }
      >
        <TransferContent />
      </Suspense>
    </div>
  );
}
