import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import {
  createPaxRuleAction,
  createSeasonAction,
  createVehicleRuleAction,
  deletePaxRuleAction,
  deleteSeasonAction,
  deleteVehicleRuleAction,
  loadDefaultPaxRulesAction,
  loadDefaultVehicleRulesAction,
  togglePaxRuleAction,
  toggleSeasonAction,
  toggleVehicleRuleAction,
} from "./actions";

export const metadata = { title: "Pricing rules" };

export default async function AdminPricingRulesPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; error?: string }>;
}) {
  await requireAdmin();
  const [vehicleRules, seasons, paxRules, params] = await Promise.all([
    prisma.vehicleRule.findMany({ orderBy: [{ sortOrder: "asc" }, { minPax: "asc" }] }),
    prisma.seasonSurcharge.findMany({ orderBy: { startDate: "asc" } }),
    prisma.paxRule.findMany({ orderBy: [{ sortOrder: "asc" }, { minAge: "asc" }] }),
    searchParams,
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pricing rules</h1>
        <p className="mt-1 text-sm text-slate-500">
          Vehicle allocation and seasonal surcharges used by the costing engine.
        </p>
      </div>

      {params.created ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Pricing rule saved.</p>
      ) : null}
      {params.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{params.error}</p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Vehicle allocation</h2>
            {vehicleRules.length === 0 ? (
              <form action={loadDefaultVehicleRulesAction}>
                <button type="submit" className="btn-outline px-3 py-1.5 text-xs">Load defaults</button>
              </form>
            ) : null}
          </div>

          {vehicleRules.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">
              No rules yet - the system uses built-in defaults for suggestions. Load them to customise.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Travellers</th>
                    <th>Vehicle</th>
                    <th>Capacity</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {vehicleRules.map((rule) => (
                    <tr key={rule.id}>
                      <td>{rule.minPax}–{rule.maxPax}</td>
                      <td>
                        {rule.vehicleName}
                        {rule.luggage ? <div className="text-xs text-slate-500">{rule.luggage}</div> : null}
                      </td>
                      <td>{rule.capacity}</td>
                      <td>
                        <span className={`badge ${rule.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                          {rule.active ? "Active" : "Off"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          <form action={toggleVehicleRuleAction}>
                            <input type="hidden" name="id" value={rule.id} />
                            <button type="submit" className="btn-ghost px-2 py-1 text-xs">{rule.active ? "Disable" : "Enable"}</button>
                          </form>
                          <form action={deleteVehicleRuleAction}>
                            <input type="hidden" name="id" value={rule.id} />
                            <button type="submit" className="btn-ghost px-2 py-1 text-xs text-red-600">Delete</button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <form action={createVehicleRuleAction} className="grid gap-2 border-t border-slate-200 p-4 sm:grid-cols-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="minPax" className="label">Min pax</label>
                <input id="minPax" name="minPax" type="number" min={1} required className="input" />
              </div>
              <div>
                <label htmlFor="maxPax" className="label">Max pax</label>
                <input id="maxPax" name="maxPax" type="number" min={1} required className="input" />
              </div>
            </div>
            <div>
              <label htmlFor="vehicleName" className="label">Vehicle name</label>
              <input id="vehicleName" name="vehicleName" required className="input" placeholder="7-seater SUV" />
            </div>
            <div>
              <label htmlFor="capacity" className="label">Seating capacity</label>
              <input id="capacity" name="capacity" type="number" min={1} required className="input" />
            </div>
            <div>
              <label htmlFor="luggage" className="label">Luggage</label>
              <input id="luggage" name="luggage" className="input" placeholder="4 bags" />
            </div>
            <div>
              <label htmlFor="sortOrder" className="label">Sort order</label>
              <input id="sortOrder" name="sortOrder" type="number" min={0} defaultValue={0} className="input" />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button type="submit" className="btn-primary px-4 py-2 text-xs">Add vehicle rule</button>
            </div>
          </form>
        </section>

        <section className="card overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Seasonal surcharges</h2>
          </div>

          {seasons.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">
              No seasonal pricing yet. Add peak season, festival or New Year surcharges below.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Season</th>
                    <th>Dates</th>
                    <th>Surcharge</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {seasons.map((season) => (
                    <tr key={season.id}>
                      <td className="font-medium text-slate-900">{season.name}</td>
                      <td className="text-xs">
                        {formatDate(season.startDate)} – {formatDate(season.endDate)}
                      </td>
                      <td>{season.surchargePercent}%</td>
                      <td>
                        <span className={`badge ${season.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                          {season.active ? "Active" : "Off"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          <form action={toggleSeasonAction}>
                            <input type="hidden" name="id" value={season.id} />
                            <button type="submit" className="btn-ghost px-2 py-1 text-xs">{season.active ? "Disable" : "Enable"}</button>
                          </form>
                          <form action={deleteSeasonAction}>
                            <input type="hidden" name="id" value={season.id} />
                            <button type="submit" className="btn-ghost px-2 py-1 text-xs text-red-600">Delete</button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <form action={createSeasonAction} className="grid gap-2 border-t border-slate-200 p-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="name" className="label">Season name</label>
              <input id="name" name="name" required className="input" placeholder="Peak winter / New Year" />
            </div>
            <div>
              <label htmlFor="startDate" className="label">From</label>
              <input id="startDate" name="startDate" type="date" required className="input" />
            </div>
            <div>
              <label htmlFor="endDate" className="label">To</label>
              <input id="endDate" name="endDate" type="date" required className="input" />
            </div>
            <div>
              <label htmlFor="surchargePercent" className="label">Surcharge %</label>
              <input id="surchargePercent" name="surchargePercent" type="number" min={0} max={100} required className="input" />
            </div>
            <div className="flex items-end justify-end">
              <button type="submit" className="btn-primary px-4 py-2 text-xs">Add season</button>
            </div>
          </form>
        </section>

        <section className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Traveller age rules</h2>
              <p className="text-xs text-slate-500">
                Child and infant charges as a percentage of the adult rate. Fully configurable.
              </p>
            </div>
            {paxRules.length === 0 ? (
              <form action={loadDefaultPaxRulesAction}>
                <button type="submit" className="btn-outline px-3 py-1.5 text-xs">Load defaults</button>
              </form>
            ) : null}
          </div>

          {paxRules.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">
              No age rules yet - the system uses built-in defaults (Child 50%, Infant 10%). Load them
              to customise.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Rule</th>
                    <th>Age band</th>
                    <th>Charge</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {paxRules.map((rule) => (
                    <tr key={rule.id}>
                      <td className="font-medium text-slate-900">{rule.name}</td>
                      <td>{rule.minAge}–{rule.maxAge} years</td>
                      <td>{rule.chargePercent}% of adult rate</td>
                      <td>
                        <span className={`badge ${rule.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                          {rule.active ? "Active" : "Off"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          <form action={togglePaxRuleAction}>
                            <input type="hidden" name="id" value={rule.id} />
                            <button type="submit" className="btn-ghost px-2 py-1 text-xs">{rule.active ? "Disable" : "Enable"}</button>
                          </form>
                          <form action={deletePaxRuleAction}>
                            <input type="hidden" name="id" value={rule.id} />
                            <button type="submit" className="btn-ghost px-2 py-1 text-xs text-red-600">Delete</button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <form action={createPaxRuleAction} className="grid gap-2 border-t border-slate-200 p-4 sm:grid-cols-5">
            <div>
              <label htmlFor="pax-name" className="label">Rule name</label>
              <input id="pax-name" name="name" required className="input" placeholder="Child" />
            </div>
            <div>
              <label htmlFor="minAge" className="label">Min age</label>
              <input id="minAge" name="minAge" type="number" min={0} required className="input" />
            </div>
            <div>
              <label htmlFor="maxAge" className="label">Max age</label>
              <input id="maxAge" name="maxAge" type="number" min={0} required className="input" />
            </div>
            <div>
              <label htmlFor="chargePercent" className="label">Charge %</label>
              <input id="chargePercent" name="chargePercent" type="number" min={0} max={300} required className="input" />
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn-primary w-full px-4 py-2 text-xs">Add rule</button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
