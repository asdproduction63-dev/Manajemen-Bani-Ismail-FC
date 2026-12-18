import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import { BillManager } from "@/components/admin/bill-manager";
import type { AdminBill, BillShare } from "@/lib/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const share = (id: number, status: BillShare["status"]): BillShare => ({
  id,
  name: `Tim ${id}`,
  team: null,
  playerId: null,
  amount: 100_000,
  status,
  paidAt: status === "paid" ? "2026-12-01T00:00:00Z" : null,
  notes: null,
});
const bill = (id: number, patch: Partial<AdminBill>): AdminBill => ({
  id,
  title: `Tagihan ${id}`,
  description: null,
  splitMethod: "per_team",
  dueDate: "2026-12-10",
  status: "open",
  matchId: null,
  totalAmount: 200_000,
  shares: [share(id * 10, "paid"), share(id * 10 + 1, "unpaid")],
  ...patch,
});
const render = (bills: AdminBill[]) =>
  renderToStaticMarkup(
    <BillManager
      initialBills={bills}
      matches={[]}
      teams={[]}
      players={[]}
      seasonName="Liga"
      today="2026-12-17"
    />,
  )
    .replace(/<[^>]+>/g, " ")
    .replace(/[\s\u00a0]+/g, " ");

it("mengelompokkan tagihan dan hanya menjumlah yang masih ditagih", () => {
  const text = render([
    bill(1, { status: "cancelled" }),
    bill(2, { shares: [share(20, "paid")] }),
    bill(3, {}),
  ]);
  expect(text).toMatch(
    /Belum terkumpul Rp 100\.000.*dari 1 tagihan.*Masih ditagih.*Tagihan 3.*sudah lewat.*1 dari 2 tim.*Selesai.*Tagihan 2.*Dibatalkan.*Tagihan 1/,
  );
});

it("menghitung total biaya bila peserta belum dipilih", () => {
  expect(render([bill(1, { shares: [] })])).toContain(
    "Belum terkumpul Rp 200.000",
  );
});

it("menjelaskan keadaan kosong", () => {
  expect(render([])).toContain("Belum ada tagihan di musim ini.");
});
