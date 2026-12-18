import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { VendorForm } from "@/components/admin/vendor-form";
import { formatDate, formatINR, humanize } from "@/lib/utils";
import {
  createSupplierRateAction,
  deleteSupplierRateAction,
  deleteVendorAction,
  toggleSupplierRateAction,
} from "../actions";

export const metadata = { title: "Edit vendor" };

export default async function EditVendorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; rate?: string }>;
}) {
  const { id } = await params;
  const [vendor, user, query] = await Promise.all([
    prisma.vendor.findUnique({
      where: { id },
      include: { rates: { orderBy: [{ serviceType: "asc" }, { name: "asc" }] } },
    }),
    getCurrentUser(),
    searchParams,
  ]);
  if (!vendor) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <nav className="text-xs text-slate-500">
            <Link href="/admin/vendors" className="hover:text-brand-700">Vendors</Link> /{" "}
            <span className="text-slate-700">{vendor.name}</span>
          </nav>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Edit vendor</h1>
        </div>
        {user?.role === "ADMIN" ? (
          <form action={deleteVendorAction}>
            <input type="hidden" name="id" value={vendor.id} />
            <button type="submit" className="btn-danger">Delete vendor</button>
          </form>
        ) : null}
      </div>

      <VendorForm
        vendor={{
          id: vendor.id,
          name: vendor.name,
          type: vendor.type,
          kind: vendor.kind,
          contactName: vendor.contactName,
          phone: vendor.phone,
          whatsapp: vendor.whatsapp,
          email: vendor.email,
          address: vendor.address,
          city: vendor.city,
          state: vendor.state,
          operatingStates: vendor.operatingStates,
          operatingCities: vendor.operatingCities,
          gstin: vendor.gstin,
          paymentTerms: vendor.paymentTerms,
          cancellationTerms: vendor.cancellationTerms,
          rating: vendor.rating,
          notes: vendor.notes,
          active: vendor.active,
        }}
      />

      <section className="card overflow-hidden">
        {query.error ? (
          <p className="m-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{query.error}</p>
        ) : null}
        {query.rate ? (
          <p className="m-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Rate saved.</p>
        ) : null}
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Rate card ({vendor.rates.length})</h2>
          <p className="mt-1 text-xs text-slate-500">
            Negotiated supplier rates. Internal only - never shown to customers.
          </p>
        </div>

        {vendor.rates.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No rates yet. Add the first rate below.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Service / rate</th>
                  <th>Destination</th>
                  <th>Unit</th>
                  <th>Rate</th>
                  <th>Validity</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {vendor.rates.map((rate) => (
                  <tr key={rate.id}>
                    <td>
                      <span className="block font-medium text-slate-900">{rate.name}</span>
                      <span className="block text-xs text-slate-500">
                        {humanize(rate.serviceType)}
                        {rate.category ? ` · ${rate.category}` : ""}
                        {rate.season ? ` · ${rate.season}` : ""}
                      </span>
                    </td>
                    <td>{rate.destination ?? "—"}</td>
                    <td className="text-xs">{humanize(rate.unit)}</td>
                    <td className="font-medium">{formatINR(rate.rate)}</td>
                    <td className="text-xs">
                      {rate.validFrom || rate.validTo
                        ? `${formatDate(rate.validFrom)} – ${formatDate(rate.validTo)}`
                        : "Always"}
                    </td>
                    <td>
                      <span className={`badge ${rate.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                        {rate.active ? "Active" : "Off"}
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <form action={toggleSupplierRateAction}>
                          <input type="hidden" name="id" value={rate.id} />
                          <input type="hidden" name="vendorId" value={vendor.id} />
                          <button type="submit" className="btn-ghost px-2 py-1 text-xs">
                            {rate.active ? "Disable" : "Enable"}
                          </button>
                        </form>
                        {user?.role === "ADMIN" ? (
                          <form action={deleteSupplierRateAction}>
                            <input type="hidden" name="id" value={rate.id} />
                            <input type="hidden" name="vendorId" value={vendor.id} />
                            <button type="submit" className="btn-ghost px-2 py-1 text-xs text-red-600">
                              Delete
                            </button>
                          </form>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form action={createSupplierRateAction} className="grid gap-3 border-t border-slate-200 p-5 sm:grid-cols-3">
          <input type="hidden" name="vendorId" value={vendor.id} />
          <div>
            <label htmlFor="serviceType" className="label">Service type</label>
            <select id="serviceType" name="serviceType" className="input" defaultValue="HOTEL">
              {["HOTEL", "VEHICLE", "MEAL", "GUIDE", "ACTIVITY", "PACKAGE", "OTHER"].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="rateName" className="label">Rate name</label>
            <input id="rateName" name="name" required className="input" placeholder="Deluxe room / Innova per day" />
          </div>
          <div>
            <label htmlFor="destination" className="label">Destination</label>
            <input id="destination" name="destination" className="input" placeholder="Munnar" />
          </div>
          <div>
            <label htmlFor="category" className="label">Category</label>
            <input id="category" name="category" className="input" placeholder="4 Star / SUV" />
          </div>
          <div>
            <label htmlFor="unit" className="label">Unit</label>
            <select id="unit" name="unit" className="input" defaultValue="PER_NIGHT">
              {["PER_NIGHT", "PER_DAY", "PER_KM", "PER_PERSON", "PACKAGE"].map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rate" className="label">Rate (₹)</label>
            <input id="rate" name="rate" type="number" min={0} required className="input" />
          </div>
          <div>
            <label htmlFor="season" className="label">Season / note</label>
            <input id="season" name="season" className="input" placeholder="Peak / Regular" />
          </div>
          <div>
            <label htmlFor="validFrom" className="label">Valid from</label>
            <input id="validFrom" name="validFrom" type="date" className="input" />
          </div>
          <div>
            <label htmlFor="validTo" className="label">Valid until</label>
            <input id="validTo" name="validTo" type="date" className="input" />
          </div>

          <details className="sm:col-span-3 rounded-lg border border-slate-200 p-3">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">
              Hotel / vehicle details (optional)
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="roomCategory" className="label">Room category</label>
                <input id="roomCategory" name="roomCategory" className="input" placeholder="Deluxe" />
              </div>
              <div>
                <label htmlFor="occupancy" className="label">Occupancy</label>
                <input id="occupancy" name="occupancy" className="input" placeholder="Double" />
              </div>
              <div>
                <label htmlFor="extraBedRate" className="label">Extra bed rate</label>
                <input id="extraBedRate" name="extraBedRate" type="number" min={0} className="input" />
              </div>
              <div>
                <label htmlFor="childRate" className="label">Child rate</label>
                <input id="childRate" name="childRate" type="number" min={0} className="input" />
              </div>
              <div>
                <label htmlFor="capacity" className="label">Vehicle capacity</label>
                <input id="capacity" name="capacity" type="number" min={1} className="input" />
              </div>
              <div>
                <label htmlFor="perKmRate" className="label">Per km rate</label>
                <input id="perKmRate" name="perKmRate" type="number" min={0} className="input" />
              </div>
              <div>
                <label htmlFor="driverAllowance" className="label">Driver allowance</label>
                <input id="driverAllowance" name="driverAllowance" type="number" min={0} className="input" />
              </div>
              <div>
                <label htmlFor="tollParking" className="label">Toll / parking</label>
                <input id="tollParking" name="tollParking" type="number" min={0} className="input" />
              </div>
              <div>
                <label htmlFor="minKm" className="label">Minimum km</label>
                <input id="minKm" name="minKm" type="number" min={0} className="input" />
              </div>
              <div>
                <label htmlFor="extraKmRate" className="label">Extra km rate</label>
                <input id="extraKmRate" name="extraKmRate" type="number" min={0} className="input" />
              </div>
              <div className="flex items-end gap-4 text-sm text-slate-700">
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="mealIncluded" className="h-4 w-4" /> Meal included
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="ac" defaultChecked className="h-4 w-4" /> AC vehicle
                </label>
              </div>
            </div>
          </details>

          <div className="sm:col-span-3">
            <label htmlFor="rateInclusions" className="label">Inclusions</label>
            <input id="rateInclusions" name="inclusions" className="input" placeholder="Breakfast, taxes, driver stay" />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="rateNotes" className="label">Notes</label>
            <input id="rateNotes" name="notes" className="input" placeholder="Negotiated for 2027 season" />
          </div>
          <div className="sm:col-span-3 flex justify-end">
            <button type="submit" className="btn-primary px-4 py-2 text-xs">Add rate</button>
          </div>
        </form>
      </section>
    </div>
  );
}
