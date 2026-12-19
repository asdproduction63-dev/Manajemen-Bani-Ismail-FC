import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { AccountManager } from "@/components/admin/account-manager";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { getDb } from "@/lib/db";
import { queryAccounts } from "@/lib/db/mutations/accounts";
import { queryPlayerOwners } from "@/lib/db/queries/members";

export const metadata: Metadata = { title: "Akun pemain" };

async function AccountsContent() {
  await requireAdminPage();
  await connection();
  const db = getDb();
  const [accounts, players] = await Promise.all([
    queryAccounts(db),
    queryPlayerOwners(db),
  ]);
  return <AccountManager accounts={accounts} players={players} />;
}

export default function AccountsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense
        fallback={
          <div role="status">
            <p className="sr-only">Memuat akun</p>
            <div aria-hidden="true" className="space-y-4">
              <div className="h-14 w-72 max-w-full bone" />
              <div className="h-20 bone" />
              <div className="h-20 bone" />
            </div>
          </div>
        }
      >
        <AccountsContent />
      </Suspense>
    </div>
  );
}
