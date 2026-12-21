import { QuickScore } from "@/components/beranda/quick-score";
import { getPageAdmin } from "@/lib/auth/admin-page";
import { getAdminMatches } from "@/lib/data/admin-matches";

/** Panel catat laga di beranda; tidak tampil sama sekali bagi selain admin. */
export async function AdminPanel() {
  if (!(await getPageAdmin())) return null;
  const data = await getAdminMatches();
  if (!data || data.teams.length < 2) return null;
  return (
    <QuickScore
      initialMatches={data.matches}
      teams={data.teams}
      players={data.players}
      transfers={data.transfers}
      initialGoals={data.goals}
      now={new Date().toISOString()}
    />
  );
}
