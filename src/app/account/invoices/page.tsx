import Link from "next/link";
import { FileText } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatINR, humanize } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Invoices & payments" };

export default async function AccountInvoicesPage() {
  const user = await requireUser();
  const [invoices, payments] = await Promise.all([
    prisma.invoice.findMany({
      where: { customerId: user.id },
      orderBy: { issueDate: "desc" },
      include: {
        booking: { select: { reference: true } },
        items: true,
        payments: { where: { status: "RECEIVED" } },
      },
    }),
    prisma.payment.findMany({
      where: { customerId: user.id, status: "RECEIVED" },
      orderBy: { paidAt: "desc" },
      include: { invoice: { select: { number: true } } },
    }),
  ]);

  const due = invoices.reduce((sum, invoice) => {
    const paid = invoice.payments.reduce((s, p) => s + p.amount, 0);
    return sum + Math.max(0, invoice.total - paid);
  }, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Invoices & payments</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your bills, payment history and pending balance.
        </p>
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3 bg-sand/70 p-5">
        <div>
          <p className="text-xs text-slate-500">Total pending</p>
          <p className="text-2xl font-bold text-slate-900">{formatINR(due)}</p>
        </div>
        <p className="max-w-sm text-xs text-slate-500">
          Pay by UPI or bank transfer using the details on your invoice. Once received, our team
          marks it in your account.
        </p>
      </div>

      {invoices.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">No invoices yet.</div>
      ) : (
        <div className="space-y-3">
          {invoices.map((invoice) => {
            const paid = invoice.payments.reduce((sum, payment) => sum + payment.amount, 0);
            const balance = Math.max(0, invoice.total - paid);
            return (
              <article key={invoice.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900">{invoice.number}</p>
                      <StatusBadge status={invoice.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Issued {formatDate(invoice.issueDate)}
                      {invoice.dueDate ? ` · Due ${formatDate(invoice.dueDate)}` : ""}
                      {invoice.booking ? ` · Booking ${invoice.booking.reference}` : ""}
                    </p>
                  </div>
                  <Link href={`/documents/invoice/${invoice.id}/pdf`} className="btn-outline px-3 py-2 text-xs">
                    <FileText size={14} aria-hidden /> Download PDF
                  </Link>
                </div>
                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                  <p><span className="text-xs text-slate-500">Total: </span><strong>{formatINR(invoice.total)}</strong></p>
                  <p><span className="text-xs text-slate-500">Paid: </span><strong className="text-emerald-700">{formatINR(paid)}</strong></p>
                  <p><span className="text-xs text-slate-500">Balance: </span><strong className="text-amber-700">{formatINR(balance)}</strong></p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <section className="card">
        <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">Payment history</h2>
        {payments.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Invoice</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{formatDate(payment.paidAt)}</td>
                    <td>{payment.invoice?.number ?? "—"}</td>
                    <td>{humanize(payment.method)}</td>
                    <td>{payment.reference ?? "—"}</td>
                    <td className="font-medium">{formatINR(payment.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
