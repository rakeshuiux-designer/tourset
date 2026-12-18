import { humanize } from "@/lib/utils";

const styles: Record<string, string> = {
  NEW: "bg-blue-100 text-blue-700",
  CONTACTED: "bg-amber-100 text-amber-700",
  QUOTED: "bg-violet-100 text-violet-700",
  NEGOTIATION: "bg-orange-100 text-orange-700",
  WON: "bg-emerald-100 text-emerald-700",
  LOST: "bg-slate-200 text-slate-600",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-slate-200 text-slate-700",
  CANCELLED: "bg-red-100 text-red-700",
  DRAFT: "bg-slate-100 text-slate-600",
  SENT: "bg-blue-100 text-blue-700",
  PARTIAL: "bg-amber-100 text-amber-700",
  PAID: "bg-emerald-100 text-emerald-700",
  OVERDUE: "bg-red-100 text-red-700",
  OPEN: "bg-blue-100 text-blue-700",
  RESOLVED: "bg-emerald-100 text-emerald-700",
  CLOSED: "bg-slate-200 text-slate-600",
  PENDING: "bg-amber-100 text-amber-700",
  AVAILABILITY_REQUESTED: "bg-amber-100 text-amber-700",
  AVAILABILITY_CONFIRMED: "bg-blue-100 text-blue-700",
  BOOKING_REQUESTED: "bg-amber-100 text-amber-700",
  BOOKING_CONFIRMED: "bg-emerald-100 text-emerald-700",
  VOUCHER_RECEIVED: "bg-emerald-100 text-emerald-700",
  PAYMENT_PENDING: "bg-orange-100 text-orange-700",
  PAYMENT_COMPLETED: "bg-emerald-100 text-emerald-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
  RECEIVED: "bg-emerald-100 text-emerald-700",
  SELECTED: "bg-brand-50 text-brand-700",
  MODIFICATION_REQUESTED: "bg-blue-100 text-blue-700",
  COUNTEROFFERED: "bg-violet-100 text-violet-700",
  FAILED: "bg-red-100 text-red-700",
  REFUNDED: "bg-slate-200 text-slate-700",
  ACCEPTED: "bg-emerald-100 text-emerald-700",
  EXPIRED: "bg-slate-200 text-slate-600",
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-amber-100 text-amber-700",
  HIGH: "bg-red-100 text-red-700",
};

export function StatusBadge({ status }: { status: string }) {
  const style = styles[status] ?? "bg-slate-100 text-slate-600";
  return <span className={`badge ${style}`}>{humanize(status)}</span>;
}
