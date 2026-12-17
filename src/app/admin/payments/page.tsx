import { prisma } from "@/lib/db";
import { formatDate, formatINR, humanize } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Payments" };

export default async function AdminPaymentsPage() {
  const [payments, totals] = await Promise.all([
    prisma.payment.findMany({
      orderBy: { paidAt: "desc" },
      include: {
        invoice: { select: { id: true, number: true } },
        booking: { select: { id: true, reference: true } },
        customer: { select: { name: true } },
      },
      take: 200,
    }),
    prisma.payment.aggregate({ _sum: { amount: true }, where: { status: "RECEIVED" } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Payments</h1>
        <p className="mt-1 text-sm text-slate-500">
          {payments.length} recorded · received {formatINR(totals._sum.amount ?? 0)}
        </p>
      </div>

      <div className="card overflow-hidden">
        {payments.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">No payments yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Against</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{formatDate(payment.paidAt)}</td>
                    <td>{payment.customer?.name ?? "—"}</td>
                    <td>
                      {payment.invoice ? (
                        <a href={`/admin/invoices/${payment.invoice.id}`} className="text-brand-700 hover:underline">
                          {payment.invoice.number}
                        </a>
                      ) : payment.booking ? (
                        <a href={`/admin/bookings/${payment.booking.id}`} className="text-brand-700 hover:underline">
                          {payment.booking.reference}
                        </a>
                      ) : (
                        "General"
                      )}
                    </td>
                    <td>{humanize(payment.method)}</td>
                    <td>{payment.reference ?? "—"}</td>
                    <td className="font-medium">{formatINR(payment.amount)}</td>
                    <td>
                      <StatusBadge status={payment.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
