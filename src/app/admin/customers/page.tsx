import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Customers" };

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";

  const customers = await prisma.user.findMany({
    where: {
      role: "CUSTOMER",
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { enquiries: true, bookings: true, invoices: true, complaints: true } },
    },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
          <p className="mt-1 text-sm text-slate-500">{customers.length} registered accounts</p>
        </div>
        <form action="/admin/customers" className="flex gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search name, email, phone…"
            aria-label="Search customers"
            className="input w-64"
          />
          <button type="submit" className="btn-primary">Search</button>
        </form>
      </div>

      <div className="card overflow-hidden">
        {customers.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">No customers found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Enquiries</th>
                  <th>Bookings</th>
                  <th>Invoices</th>
                  <th>Complaints</th>
                  <th>Joined</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <span className="block font-medium text-slate-900">{customer.name}</span>
                      <span className="block text-xs text-slate-500">{customer.email}</span>
                    </td>
                    <td>{customer.phone ?? "—"}</td>
                    <td>{customer._count.enquiries}</td>
                    <td>{customer._count.bookings}</td>
                    <td>{customer._count.invoices}</td>
                    <td>{customer._count.complaints}</td>
                    <td className="text-xs text-slate-500">{formatDate(customer.createdAt)}</td>
                    <td className="text-right">
                      <Link
                        href={`/admin/customers/${customer.id}`}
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
