import { PAYMENT_STATUS_LABEL, type PaymentStatus } from "@/lib/bills";

const STYLE: Record<PaymentStatus, string> = {
  unpaid: "border-navy text-navy",
  partial: "border-tint bg-tint text-navy",
  paid: "border-navy bg-navy text-white",
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-[4px] border-2 px-2 py-0.5 text-sm font-semibold ${STYLE[status]}`}
    >
      {PAYMENT_STATUS_LABEL[status]}
    </span>
  );
}
