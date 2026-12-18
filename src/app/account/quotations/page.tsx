import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Quotations" };

export default async function AccountQuotationsPage() {
  const user = await requireUser();
  const quotations = await prisma.itinerary.findMany({
    where: { enquiry: { customerId: user.id }, versions: { some: {} } },
    orderBy: { updatedAt: "desc" },
    include: {
      enquiry: { select: { reference: true, destination: true } },
      versions: { orderBy: { version: "desc" }, take: 1 },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My quotations</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review the quotes we sent, accept them, or ask for changes.
        </p>
      </div>

      {quotations.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          No quotations yet. Once our team sends one, it appears here.
        </div>
      ) : (
        <div className="space-y-3">
          {quotations.map((quotation) => (
            <Link
              key={quotation.id}
              href={`/account/quotations/${quotation.id}`}
              className="card block p-5 transition hover:shadow-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900">
                    {quotation.quotationRef ?? quotation.title}
                  </p>
                  <StatusBadge status={quotation.status} />
                  <StatusBadge status={quotation.customerStatus} />
                </div>
                <p className="text-lg font-bold text-slate-900">{formatINR(quotation.totalPrice)}</p>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {quotation.title} · {quotation.enquiry.destination}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Enquiry {quotation.enquiry.reference} · Version {quotation.versions[0]?.version ?? "—"} ·{" "}
                {quotation.validUntil ? `Valid until ${formatDate(quotation.validUntil)}` : "No expiry set"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
