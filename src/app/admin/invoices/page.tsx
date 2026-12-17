import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate, formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Invoices" };

export default async function AdminInvoicesPage() {
  const [invoices, totals] = await Promise.all([
    prisma.invoice.findMany({
      orderBy: { issueDate: "desc" },
      include: {
        customer: { select: { name: true } },
        booking: { select: { reference: true } },
      },
      take: 100,
    }),
    prisma.invoice.aggregate({ _sum: { total: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Invoices</h1>
        <p className="mt-1 text-sm text-slate-500">
          {invoices.length} shown · invoiced value {formatINR(totals._sum.total ?? 0)}
        </p>
      </div>

      <div className="card overflow-hidden">
        {invoices.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">
            No invoices yet. Generate one from a booking.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Booking</th>
                  <th>Issued</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td className="font-medium text-slate-900">{invoice.number}</td>
                    <td>{invoice.customer?.name ?? "Walk-in"}</td>
                    <td>{invoice.booking?.reference ?? "—"}</td>
                    <td>{formatDate(invoice.issueDate)}</td>
                    <td>{formatINR(invoice.total)}</td>
                    <td>
                      <StatusBadge status={invoice.status} />
                    </td>
                    <td className="text-right">
                      <Link
                        href={`/admin/invoices/${invoice.id}`}
                        className="text-sm font-semibold text-brand-700 hover:underline"
                      >
                        Open
                      </Link>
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
