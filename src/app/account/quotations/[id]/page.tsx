import Link from "next/link";
import { notFound } from "next/navigation";
import { Car, Download, Hotel, MapPin, Utensils } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatDateTime, formatINR, humanize } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import {
  acceptQuotationAction,
  counterofferAction,
  rejectQuotationAction,
  requestModificationAction,
} from "../actions";

export const metadata = { title: "Quotation" };

export default async function AccountQuotationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ accepted?: string; rejected?: string; requested?: string; offered?: string; error?: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const query = await searchParams;

  const quotation = await prisma.itinerary.findFirst({
    where: { id, enquiry: { customerId: user.id } },
    include: {
      enquiry: { select: { reference: true, destination: true, name: true } },
      days: { orderBy: { dayNumber: "asc" } },
      roomLines: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          roomType: true,
          occupancy: true,
          rooms: true,
          nights: true,
          mealPlan: true,
          mealIncluded: true,
        },
      },
      items: {
        orderBy: { id: "asc" },
        select: { id: true, type: true, description: true, quantity: true, unitPrice: true, amount: true },
      },
      versions: {
        orderBy: { version: "desc" },
        select: { id: true, version: true, sellingPrice: true, createdAt: true, note: true },
      },
      messages: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!quotation) notFound();

  const expired = Boolean(quotation.validUntil && quotation.validUntil < new Date());
  const canRespond =
    quotation.customerStatus === "PENDING" && quotation.status === "SENT" && !expired;

  return (
    <div className="space-y-6">
      <div>
        <nav className="text-xs text-slate-500">
          <Link href="/account/quotations" className="hover:text-brand-700">My quotations</Link> /{" "}
          <span className="text-slate-700">{quotation.quotationRef ?? quotation.title}</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">{quotation.title}</h1>
          <StatusBadge status={quotation.status} />
          <StatusBadge status={quotation.customerStatus} />
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Enquiry {quotation.enquiry.reference} · {quotation.enquiry.destination} ·{" "}
          {quotation.paxAdults} adults
          {quotation.paxChildren ? `, ${quotation.paxChildren} children` : ""} · {quotation.rooms} room
          {quotation.rooms === 1 ? "" : "s"}
        </p>
      </div>

      {query.accepted ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Quotation accepted. Your booking will be confirmed by our team.
        </p>
      ) : null}
      {query.rejected ? (
        <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">Quotation rejected.</p>
      ) : null}
      {query.requested ? (
        <p className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700">
          Modification request sent to our team.
        </p>
      ) : null}
      {query.offered ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Counteroffer sent. Our team will respond.
        </p>
      ) : null}
      {query.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{query.error}</p>
      ) : null}
      {expired && quotation.customerStatus === "PENDING" ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          This quotation has expired. Please request a fresh quote.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Day-wise itinerary</h2>
            <div className="mt-4 space-y-3">
              {quotation.days.map((day) => (
                <div key={day.id} className="rounded-xl border border-slate-200 p-4">
                  <p className="text-sm font-semibold text-slate-900">
                    Day {day.dayNumber} · {day.title}
                  </p>
                  {day.description ? (
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{day.description}</p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-600">
                    {day.hotelName ? (
                      <span className="badge bg-slate-100"><Hotel size={11} className="mr-1" aria-hidden /> {day.hotelName}</span>
                    ) : null}
                    {day.hotelCategory ? <span className="badge bg-slate-100">{day.hotelCategory}</span> : null}
                    {day.vehicle ? (
                      <span className="badge bg-slate-100"><Car size={11} className="mr-1" aria-hidden /> {day.vehicle}</span>
                    ) : null}
                    {day.breakfast || day.lunch || day.dinner ? (
                      <span className="badge bg-slate-100">
                        <Utensils size={11} className="mr-1" aria-hidden />
                        {[day.breakfast && "Breakfast", day.lunch && "Lunch", day.dinner && "Dinner"].filter(Boolean).join(", ")}
                      </span>
                    ) : null}
                    {day.overnightStay ? (
                      <span className="badge bg-slate-100"><MapPin size={11} className="mr-1" aria-hidden /> {day.overnightStay}</span>
                    ) : null}
                  </div>
                  {day.places ? <p className="mt-1 text-xs text-slate-500">Places: {day.places}</p> : null}
                </div>
              ))}
            </div>
          </section>

          {quotation.roomLines.length > 0 ? (
            <section className="card p-5">
              <h2 className="font-semibold text-slate-900">Stay & travellers</h2>
              <p className="mt-1 text-xs text-slate-500">
                {quotation.paxAdults} adults
                {quotation.paxChildren ? `, ${quotation.paxChildren} children` : ""}
                {quotation.infants ? `, ${quotation.infants} infants` : ""} · {quotation.rooms} room
                {quotation.rooms === 1 ? "" : "s"}
              </p>
              <ul className="mt-3 space-y-1 text-sm text-slate-600">
                {quotation.roomLines.map((room) => (
                  <li key={room.id}>
                    • {room.rooms} × {room.roomType} · {room.nights} night{room.nights === 1 ? "" : "s"}
                    {room.occupancy ? ` · ${room.occupancy} occupancy` : ""}
                    {room.mealPlan ? ` · Meal plan ${room.mealPlan}${room.mealIncluded ? " (included)" : ""}` : ""}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Price breakdown</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Particulars</th>
                    <th className="text-right">Qty</th>
                    <th className="text-right">Rate</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {quotation.items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.description}</td>
                      <td className="text-right">{item.quantity}</td>
                      <td className="text-right">{formatINR(item.unitPrice)}</td>
                      <td className="text-right">{formatINR(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 ml-auto w-full max-w-xs space-y-1 text-sm">
              {quotation.taxAmount > 0 ? (
                <div className="flex justify-between">
                  <span className="text-slate-500">GST ({quotation.taxPercent}%)</span>
                  <span>{formatINR(quotation.taxAmount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
                <span>Total</span>
                <span>{formatINR(quotation.totalPrice)}</span>
              </div>
            </div>
          </section>

          {quotation.terms ? (
            <section className="card p-5">
              <h2 className="font-semibold text-slate-900">Terms & conditions</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{quotation.terms}</p>
            </section>
          ) : null}

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Version history</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {quotation.versions.map((version) => (
                <li key={version.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                  <span>
                    Version {version.version}
                    {version.note ? <span className="text-xs text-slate-500"> · {version.note}</span> : null}
                  </span>
                  <span className="text-xs text-slate-500">
                    {formatDateTime(version.createdAt)} · {formatINR(version.sellingPrice)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {quotation.messages.length > 0 ? (
            <section className="card p-5">
              <h2 className="font-semibold text-slate-900">Messages</h2>
              <ul className="mt-3 space-y-2">
                {quotation.messages.map((message) => (
                  <li key={message.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                    <p className="text-xs font-medium text-slate-500">
                      {humanize(message.authorRole)} · {formatDateTime(message.createdAt)}
                      {message.offeredAmount ? ` · offered ${formatINR(message.offeredAmount)}` : ""}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-slate-700">{message.message}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Quotation total</p>
            <p className="mt-1 text-3xl font-bold text-slate-900">{formatINR(quotation.totalPrice)}</p>
            <p className="mt-1 text-xs text-slate-500">
              {quotation.validUntil ? `Valid until ${formatDate(quotation.validUntil)}` : "No expiry set"}
            </p>
            <Link href={`/documents/itinerary/${quotation.id}/pdf`} className="btn-outline mt-3 w-full">
              <Download size={15} aria-hidden /> Download PDF
            </Link>
          </div>

          {canRespond ? (
            <div className="card space-y-4 p-5">
              <div>
                <form action={acceptQuotationAction}>
                  <input type="hidden" name="id" value={quotation.id} />
                  <button type="submit" className="btn-primary w-full">Accept quotation</button>
                </form>
              </div>

              <form action={counterofferAction} className="space-y-2 border-t border-slate-200 pt-3">
                <input type="hidden" name="id" value={quotation.id} />
                <label htmlFor="offer-amount" className="label">Counteroffer (₹)</label>
                <input id="offer-amount" name="amount" type="number" min={1} className="input" required />
                <textarea name="message" rows={2} className="input" placeholder="Reason for your offer (optional)" />
                <button type="submit" className="btn-outline w-full py-2 text-xs">Send counteroffer</button>
              </form>

              <form action={requestModificationAction} className="space-y-2 border-t border-slate-200 pt-3">
                <input type="hidden" name="id" value={quotation.id} />
                <label htmlFor="mod-message" className="label">Request changes</label>
                <textarea
                  id="mod-message"
                  name="message"
                  rows={3}
                  required
                  className="input"
                  placeholder="Change hotel category, add a day, different vehicle…"
                />
                <button type="submit" className="btn-outline w-full py-2 text-xs">Request modification</button>
              </form>

              <form action={rejectQuotationAction} className="space-y-2 border-t border-slate-200 pt-3">
                <input type="hidden" name="id" value={quotation.id} />
                <label htmlFor="reject-comment" className="label">Reject quotation</label>
                <textarea id="reject-comment" name="comment" rows={2} className="input" placeholder="Reason (optional)" />
                <button type="submit" className="btn-ghost w-full text-xs text-red-600">Reject</button>
              </form>
            </div>
          ) : (
            <div className="card p-5 text-sm">
              <p className="font-semibold text-slate-900">Your response</p>
              <p className="mt-1 text-slate-600">{humanize(quotation.customerStatus)}</p>
              {quotation.customerComment ? (
                <p className="mt-2 text-xs text-slate-500">“{quotation.customerComment}”</p>
              ) : null}
              {quotation.counterofferAmount ? (
                <p className="mt-1 text-xs text-slate-500">
                  Counteroffer: {formatINR(quotation.counterofferAmount)}
                </p>
              ) : null}
              {quotation.respondedAt ? (
                <p className="mt-2 text-xs text-slate-400">Responded {formatDateTime(quotation.respondedAt)}</p>
              ) : null}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
