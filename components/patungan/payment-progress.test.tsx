import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PaymentProgress } from "@/components/patungan/payment-progress";
import type { PaymentSummary } from "@/lib/bills";

const render = (summary: Partial<PaymentSummary>) =>
  renderToStaticMarkup(
    <PaymentProgress
      summary={{
        collected: 300_000,
        total: 750_000,
        paidCount: 2,
        count: 5,
        percent: 40,
        status: "partial",
        ...summary,
      }}
    />,
  ).replace(/\u00a0/g, " ");

describe("PaymentProgress", () => {
  it("menulis persentase, lebar bar, dan sisa yang kurang", () => {
    const html = render({});
    expect(html).toContain("40%");
    expect(html).toContain("width:40%");
    expect(html).toContain("Masih kurang Rp 450.000");
  });

  it("tidak menulis sisa saat sudah lunas", () => {
    expect(render({ collected: 750_000, percent: 100 })).not.toContain(
      "kurang",
    );
  });
});
