import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Star, Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate, formatDateTime, formatINR, humanize } from "@/lib/utils";
import { DEFAULT_PAX_RULES, DEFAULT_VEHICLE_RULES, seasonSurchargePercentFor, suggestVehicle } from "@/lib/pricing";
import { StatusBadge } from "@/components/status-badge";
import { ItineraryBuilder } from "@/components/admin/itinerary-builder";
import { addRateToItineraryAction, deleteItineraryAction, sendQuotationAction, setFinalItineraryAction } from "../../../actions";
import { createBookingAction } from "@/app/admin/bookings/actions";

export const metadata = { title: "Itinerary builder" };

export default async function ItineraryBuilderPage({
  params,
}: {
  params: Promise<{ id: string; itineraryId: string }>;
}) {
  const { id, itineraryId } = await params;

  const [itinerary, vehicleRules, seasons, supplierRates, paxRuleRows] = await Promise.all([
    prisma.itinerary.findFirst({
      where: { id: itineraryId, enquiryId: id },
      include: {
        enquiry: {
          select: {
            reference: true,
            name: true,
            destination: true,
            adults: true,
            children: true,
            rooms: true,
            travelDate: true,
          },
        },
        days: { orderBy: { dayNumber: "asc" } },
        items: { orderBy: { id: "asc" } },
        roomLines: { orderBy: { id: "asc" } },
        booking: { select: { id: true, reference: true } },
        versions: { orderBy: { version: "desc" } },
        messages: { orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.vehicleRule.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.seasonSurcharge.findMany({ where: { active: true } }),
    prisma.supplierRate.findMany({
      where: { active: true },
      include: { vendor: { select: { name: true } } },
      orderBy: [{ serviceType: "asc" }, { name: "asc" }],
      take: 300,
    }),
    prisma.paxRule.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  if (!itinerary) notFound();

  const rules = vehicleRules.length ? vehicleRules : DEFAULT_VEHICLE_RULES;
  const pax = itinerary.enquiry.adults + itinerary.enquiry.children;
  const suggestion = suggestVehicle(pax, rules);
  const seasonPercent = seasonSurchargePercentFor(itinerary.enquiry.travelDate, seasons);
  const vehicleOptions = Array.from(new Set(rules.filter((rule) => rule.active).map((rule) => rule.vehicleName)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <nav className="text-xs text-slate-500">
            <Link href="/admin/enquiries" className="hover:text-brand-700">
              Enquiries
            </Link>{" "}
            /{" "}
            <Link href={`/admin/enquiries/${id}`} className="hover:text-brand-700">
              {itinerary.enquiry.reference}
            </Link>{" "}
            / <span className="text-slate-700">Itinerary</span>
          </nav>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{itinerary.title}</h1>
            {itinerary.isFinal ? (
              <span className="badge bg-emerald-100 text-emerald-700">
                <Star size={11} aria-hidden className="mr-1" /> Final
              </span>
            ) : null}
            <StatusBadge status={itinerary.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {itinerary.enquiry.name} · {itinerary.enquiry.destination} ·{" "}
            {itinerary.enquiry.adults} adults
            {itinerary.enquiry.children ? `, ${itinerary.enquiry.children} children` : ""} · travel{" "}
            {formatDate(itinerary.enquiry.travelDate)} · total{" "}
            <strong className="text-slate-700">{formatINR(itinerary.totalPrice)}</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/enquiries/${id}/itineraries/${itinerary.id}/pdf`}
            target="_blank"
            className="btn-primary"
          >
            <Download size={15} aria-hidden /> Download PDF
          </Link>
          {!itinerary.isFinal ? (
            <form action={setFinalItineraryAction}>
              <input type="hidden" name="id" value={itinerary.id} />
              <input type="hidden" name="enquiryId" value={id} />
              <button type="submit" className="btn-outline">
                <Star size={15} aria-hidden /> Mark as final
              </button>
            </form>
          ) : null}
          <form action={deleteItineraryAction}>
            <input type="hidden" name="id" value={itinerary.id} />
            <input type="hidden" name="enquiryId" value={id} />
            <button type="submit" className="btn-danger">
              <Trash2 size={15} aria-hidden /> Delete
            </button>
          </form>
        </div>
      </div>

      <div className="rounded-lg bg-slate-100 px-4 py-3 text-xs text-slate-600">
        Quote <strong>{itinerary.quotationRef ?? "—"}</strong> · Version{" "}
        <strong>{itinerary.versionName}</strong> · Status <strong>{humanize(itinerary.status)}</strong>{" "}
        · Last updated {formatDate(itinerary.updatedAt)} · PDF uses the company branding from
        Settings.
      </div>

      {itinerary.status === "ACCEPTED" || itinerary.customerStatus === "ACCEPTED" ? (
        <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Accepted by the customer{itinerary.respondedAt ? ` on ${formatDateTime(itinerary.respondedAt)}` : ""}.
          This quotation is locked - create a new itinerary version for further changes.
        </div>
      ) : null}

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-slate-900">Customer quotation</h2>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={itinerary.customerStatus} />
            {itinerary.sentAt ? (
              <span className="text-xs text-slate-500">Sent {formatDateTime(itinerary.sentAt)}</span>
            ) : null}
          </div>
        </div>

        {itinerary.customerStatus !== "PENDING" && itinerary.customerStatus !== "ACCEPTED" ? (
          <div className="mt-2 rounded-lg bg-slate-50 p-3 text-sm">
            <p className="font-medium text-slate-800">
              Customer response: {humanize(itinerary.customerStatus)}
            </p>
            {itinerary.customerComment ? (
              <p className="text-slate-600">“{itinerary.customerComment}”</p>
            ) : null}
            {itinerary.counterofferAmount ? (
              <p className="text-slate-600">Counteroffer: {formatINR(itinerary.counterofferAmount)}</p>
            ) : null}
          </div>
        ) : null}

        {itinerary.status !== "ACCEPTED" && itinerary.customerStatus !== "ACCEPTED" ? (
          <form action={sendQuotationAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input type="hidden" name="id" value={itinerary.id} />
            <input type="hidden" name="enquiryId" value={itinerary.enquiryId} />
            <input name="note" className="input flex-1" placeholder="Note for this version (optional)" />
            <button type="submit" className="btn-primary">
              Send quotation{" "}
              {itinerary.versions.length ? `v${itinerary.versions[0].version + 1}` : "v1"}
            </button>
          </form>
        ) : null}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Version history
            </h3>
            <ul className="mt-2 space-y-1 text-sm">
              {itinerary.versions.length === 0 ? (
                <li className="text-slate-500">Not sent yet.</li>
              ) : (
                itinerary.versions.map((version) => (
                  <li key={version.id} className="flex justify-between gap-2 rounded border border-slate-200 px-2 py-1">
                    <span>
                      v{version.version}
                      {version.note ? ` · ${version.note}` : ""}
                    </span>
                    <span className="text-xs text-slate-500">
                      {formatINR(version.sellingPrice)} · {formatDate(version.createdAt)}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Negotiation messages
            </h3>
            <ul className="mt-2 space-y-1 text-sm">
              {itinerary.messages.length === 0 ? (
                <li className="text-slate-500">No messages yet.</li>
              ) : (
                itinerary.messages.map((message) => (
                  <li key={message.id} className="rounded border border-slate-200 px-2 py-1">
                    <p className="text-xs text-slate-500">
                      {humanize(message.authorRole)} · {formatDateTime(message.createdAt)}
                      {message.offeredAmount ? ` · ${formatINR(message.offeredAmount)}` : ""}
                    </p>
                    <p className="text-slate-700">{message.message}</p>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      </section>

      {itinerary.booking ? (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <span className="text-slate-700">
            This itinerary is booked as{" "}
            <Link
              href={`/admin/bookings/${itinerary.booking.id}`}
              className="font-semibold text-brand-700 hover:underline"
            >
              {itinerary.booking.reference}
            </Link>
            .
          </span>
          <Link href={`/admin/bookings/${itinerary.booking.id}`} className="btn-outline px-3 py-2 text-xs">
            Open booking
          </Link>
        </div>
      ) : (
        <section className="card p-5">
          <h2 className="font-semibold text-slate-900">Convert to booking</h2>
          <p className="mt-1 text-xs text-slate-500">
            Creates a confirmed booking, marks this itinerary final and the enquiry as won.
          </p>
          <form action={createBookingAction} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input type="hidden" name="itineraryId" value={itinerary.id} />
            <div>
              <label htmlFor="bk-travel" className="label">Travel date *</label>
              <input
                id="bk-travel"
                name="travelDate"
                type="date"
                required
                defaultValue={itinerary.enquiry.travelDate ? itinerary.enquiry.travelDate.toISOString().slice(0, 10) : ""}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="bk-return" className="label">Return date</label>
              <input id="bk-return" name="returnDate" type="date" className="input" />
            </div>
            <div>
              <label htmlFor="bk-total" className="label">Total (₹)</label>
              <input
                id="bk-total"
                name="totalAmount"
                type="number"
                min={0}
                defaultValue={itinerary.totalPrice}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="bk-advance" className="label">Advance (₹)</label>
              <input id="bk-advance" name="advanceAmount" type="number" min={0} defaultValue={0} className="input" />
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn-primary w-full">
                Create booking
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Add from supplier rate card</h2>
        {supplierRates.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            No active supplier rates yet. Add them under Vendors → Rate card.
          </p>
        ) : (
          <form action={addRateToItineraryAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input type="hidden" name="itineraryId" value={itinerary.id} />
            <input type="hidden" name="enquiryId" value={itinerary.enquiryId} />
            <select name="rateId" className="input flex-1" aria-label="Supplier rate">
              {supplierRates.map((rate) => (
                <option key={rate.id} value={rate.id}>
                  {rate.vendor.name} · {rate.name} · {formatINR(rate.rate)} ({humanize(rate.unit)})
                </option>
              ))}
            </select>
            <button type="submit" className="btn-outline">Add cost item</button>
          </form>
        )}
        <p className="mt-2 text-xs text-slate-500">
          Adds a line to the price breakdown with the supplier cost filled in. Refresh after adding,
          then adjust the selling rate.
        </p>
      </section>

      <ItineraryBuilder
        itinerary={{
          id: itinerary.id,
          enquiryId: itinerary.enquiryId,
          title: itinerary.title,
          versionName: itinerary.versionName,
          validUntil: itinerary.validUntil ? itinerary.validUntil.toISOString().slice(0, 10) : null,
          notes: itinerary.notes,
          terms: itinerary.terms,
          marginType: itinerary.marginType,
          marginValue: itinerary.marginValue,
          discountAmount: itinerary.discountAmount,
          taxPercent: itinerary.taxPercent,
          vehicleType: itinerary.vehicleType,
          vehicleCount: itinerary.vehicleCount,
          vehicleRate: itinerary.vehicleRate,
          paxAdults: itinerary.paxAdults,
          paxChildren: itinerary.paxChildren,
          rooms: itinerary.rooms,
          adultRate: itinerary.adultRate,
          childAges: itinerary.childAges,
          infants: itinerary.infants,
          roomLines: itinerary.roomLines.map((room) => ({
            roomType: room.roomType,
            occupancy: room.occupancy,
            rooms: room.rooms,
            nights: room.nights,
            ratePerNight: room.ratePerNight,
            extraBeds: room.extraBeds,
            extraBedRate: room.extraBedRate,
            mealPlan: room.mealPlan,
            mealIncluded: room.mealIncluded,
            notes: room.notes,
          })),
          days: itinerary.days.map((day) => ({
            dayNumber: day.dayNumber,
            title: day.title,
            description: day.description,
            breakfast: day.breakfast,
            lunch: day.lunch,
            dinner: day.dinner,
            hotelName: day.hotelName,
            hotelCategory: day.hotelCategory,
            vehicle: day.vehicle,
            guide: day.guide,
            places: day.places,
            overnightStay: day.overnightStay,
          })),
          items: itinerary.items.map((item) => ({
            type: item.type,
            description: item.description,
            quantity: item.quantity,
            cost: item.cost,
            unitPrice: item.unitPrice,
            coveredByRoom: item.coveredByRoom,
          })),
        }}
        vehicleOptions={vehicleOptions}
        suggestedVehicle={suggestion.label}
        seasonSurchargePercent={seasonPercent}
        paxRules={paxRuleRows.length ? paxRuleRows : DEFAULT_PAX_RULES}
      />
    </div>
  );
}
