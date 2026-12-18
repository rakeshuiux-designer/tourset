"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { savePackageAction, type PackageFormState } from "@/app/admin/packages/actions";

export type PackageDayInput = {
  dayNumber: number;
  title: string;
  description?: string | null;
  meals?: string | null;
  hotelCategory?: string | null;
  hotelName?: string | null;
  transfer?: string | null;
  places?: string | null;
  nightStay?: string | null;
  activities?: string | null;
};

export type PackageInput = {
  id: string;
  title: string;
  slug: string;
  state: string;
  location: string;
  summary: string | null;
  description: string | null;
  highlights: string | null;
  inclusions: string | null;
  exclusions: string | null;
  durationDays: number;
  durationNights: number;
  basePrice: number;
  priceNote: string | null;
  discountPercent: number | null;
  route: string | null;
  features: string | null;
  themes: string | null;
  packageType: string;
  hotelCategory: string | null;
  flightIncluded: boolean;
  category: string | null;
  coverImage: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  featured: boolean;
  published: boolean;
  days: PackageDayInput[];
};

const initialState: PackageFormState = {};

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal", "Andaman & Nicobar Islands", "Chandigarh",
  "Dadra & Nagar Haveli and Daman & Diu", "Delhi", "Jammu & Kashmir", "Ladakh",
  "Lakshadweep", "Puducherry",
];

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Saving…" : "Save package"}
    </button>
  );
}

function emptyDay(index: number): PackageDayInput {
  return {
    dayNumber: index + 1,
    title: "",
    description: "",
    meals: "Breakfast, Dinner",
    hotelCategory: "",
    hotelName: "",
    transfer: "",
    places: "",
    nightStay: "",
    activities: "",
  };
}

export function PackageForm({ pkg }: { pkg?: PackageInput }) {
  const [state, formAction] = useActionState(savePackageAction, initialState);
  const [days, setDays] = useState<PackageDayInput[]>(
    pkg?.days?.length ? pkg.days : [emptyDay(0)],
  );
  const selectedFeatures = (pkg?.features ?? "Meals,Transfer,Sightseeing,Hotel")
    .split(",")
    .map((feature) => feature.trim());

  function updateDay(index: number, patch: Partial<PackageDayInput>) {
    setDays((current) =>
      current.map((day, i) => (i === index ? { ...day, ...patch } : day)),
    );
  }

  function addDay() {
    setDays((current) => [...current, emptyDay(current.length)]);
  }

  function removeDay(index: number) {
    setDays((current) => current.filter((_, i) => i !== index));
  }

  function moveDay(index: number, direction: -1 | 1) {
    setDays((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <form action={formAction} className="space-y-6">
      {pkg ? <input type="hidden" name="id" value={pkg.id} /> : null}
      <input type="hidden" name="days" value={JSON.stringify(days)} />

      {state.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {state.error}
        </p>
      ) : null}

      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Basics</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="title" className="label">
              Title *
            </label>
            <input id="title" name="title" required defaultValue={pkg?.title} className="input" />
          </div>
          <div>
            <label htmlFor="slug" className="label">
              Slug
            </label>
            <input
              id="slug"
              name="slug"
              defaultValue={pkg?.slug}
              className="input"
              placeholder="auto from title"
            />
          </div>
          <div>
            <label htmlFor="category" className="label">
              Category
            </label>
            <input
              id="category"
              name="category"
              defaultValue={pkg?.category ?? ""}
              className="input"
              placeholder="Honeymoon, Family, Adventure…"
            />
          </div>
          <div>
            <label htmlFor="state" className="label">
              State / UT *
            </label>
            <input
              id="state"
              name="state"
              required
              defaultValue={pkg?.state}
              list="indian-states"
              className="input"
            />
            <datalist id="indian-states">
              {INDIAN_STATES.map((stateName) => (
                <option key={stateName} value={stateName} />
              ))}
            </datalist>
          </div>
          <div>
            <label htmlFor="location" className="label">
              Locations covered *
            </label>
            <input
              id="location"
              name="location"
              required
              defaultValue={pkg?.location}
              className="input"
              placeholder="Srinagar, Gulmarg, Pahalgam"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="durationDays" className="label">
                Days
              </label>
              <input
                id="durationDays"
                name="durationDays"
                type="number"
                min={1}
                defaultValue={pkg?.durationDays ?? 3}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="durationNights" className="label">
                Nights
              </label>
              <input
                id="durationNights"
                name="durationNights"
                type="number"
                min={0}
                defaultValue={pkg?.durationNights ?? 2}
                className="input"
              />
            </div>
          </div>
          <div>
            <label htmlFor="basePrice" className="label">
              Starting price per person (₹)
            </label>
            <input
              id="basePrice"
              name="basePrice"
              type="number"
              min={0}
              defaultValue={pkg?.basePrice ?? 0}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="priceNote" className="label">
              Price note
            </label>
            <input
              id="priceNote"
              name="priceNote"
              defaultValue={pkg?.priceNote ?? ""}
              className="input"
              placeholder="Twin sharing, taxes extra…"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="route" className="label">
              Route (shown on the package card)
            </label>
            <input
              id="route"
              name="route"
              defaultValue={pkg?.route ?? ""}
              className="input"
              placeholder="Munnar(2N) → Thekkady(1N) → Alleppey(1N)"
            />
          </div>
          <div>
            <label htmlFor="discountPercent" className="label">
              Discount % (badge on card)
            </label>
            <input
              id="discountPercent"
              name="discountPercent"
              type="number"
              min={0}
              max={90}
              defaultValue={pkg?.discountPercent ?? 0}
              className="input"
            />
          </div>
          <div>
            <span className="label">Card features</span>
            <div className="flex flex-wrap gap-4 pt-1 text-sm text-slate-700">
              {["Meals", "Transfer", "Sightseeing", "Hotel"].map((feature) => (
                <label key={feature} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    name="features"
                    value={feature}
                    defaultChecked={selectedFeatures.includes(feature)}
                    className="h-4 w-4"
                  />
                  {feature}
                </label>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="hotelCategory" className="label">
              Hotel category
            </label>
            <select
              id="hotelCategory"
              name="hotelCategory"
              defaultValue={pkg?.hotelCategory ?? ""}
              className="input"
            >
              <option value="">Not specified</option>
              <option value="3">3 Star</option>
              <option value="4">4 Star</option>
              <option value="5">5 Star</option>
              <option value="MIXED">Mixed categories</option>
            </select>
          </div>
          <div>
            <label htmlFor="packageType" className="label">
              Package type
            </label>
            <select
              id="packageType"
              name="packageType"
              defaultValue={pkg?.packageType ?? "FIT"}
              className="input"
            >
              <option value="FIT">Individual / customisable</option>
              <option value="GROUP">Group package</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="themes" className="label">
              Themes (comma separated)
            </label>
            <input
              id="themes"
              name="themes"
              defaultValue={pkg?.themes ?? ""}
              className="input"
              placeholder="Honeymoon, Family, Adventure"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="summary" className="label">
              Short summary
            </label>
            <input
              id="summary"
              name="summary"
              defaultValue={pkg?.summary ?? ""}
              className="input"
              maxLength={300}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="description" className="label">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={4}
              defaultValue={pkg?.description ?? ""}
              className="input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="coverImage" className="label">
              Cover image URL
            </label>
            <input
              id="coverImage"
              name="coverImage"
              defaultValue={pkg?.coverImage ?? ""}
              className="input"
              placeholder="https://… or /uploads/…"
            />
            <p className="mt-1 text-xs text-slate-500">
              Paste a hosted image URL, or upload a file below.
            </p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="coverFile" className="label">
              Upload cover image (optional)
            </label>
            <input
              id="coverFile"
              name="coverFile"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              className="input file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand-700"
            />
            <p className="mt-1 text-xs text-slate-500">
              JPG, PNG, WebP or SVG, up to 5 MB. An uploaded file overrides the URL.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="featured" defaultChecked={pkg?.featured} className="h-4 w-4" />
            Featured on home page
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="published" defaultChecked={pkg?.published} className="h-4 w-4" />
            Published (visible on website)
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              name="flightIncluded"
              defaultChecked={pkg?.flightIncluded}
              className="h-4 w-4"
            />
            Flight included
          </label>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Day-wise itinerary template</h2>
          <button type="button" onClick={addDay} className="btn-outline px-3 py-2 text-xs">
            <Plus size={14} aria-hidden /> Add day
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {days.map((day, index) => (
            <div key={index} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-800">Day {index + 1}</p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveDay(index, -1)}
                    className="btn-ghost p-1.5"
                    aria-label="Move day up"
                  >
                    <ArrowUp size={15} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveDay(index, 1)}
                    className="btn-ghost p-1.5"
                    aria-label="Move day down"
                  >
                    <ArrowDown size={15} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeDay(index)}
                    className="btn-ghost p-1.5 text-red-600 hover:bg-red-50"
                    aria-label="Remove day"
                  >
                    <Trash2 size={15} aria-hidden />
                  </button>
                </div>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label">Day title</label>
                  <input
                    value={day.title}
                    onChange={(event) => updateDay(index, { title: event.target.value })}
                    className="input"
                    placeholder="Arrival in Srinagar"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Description</label>
                  <textarea
                    value={day.description ?? ""}
                    onChange={(event) => updateDay(index, { description: event.target.value })}
                    rows={2}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Meals</label>
                  <input
                    value={day.meals ?? ""}
                    onChange={(event) => updateDay(index, { meals: event.target.value })}
                    className="input"
                    placeholder="Breakfast, Dinner"
                  />
                </div>
                <div>
                  <label className="label">Hotel category</label>
                  <input
                    value={day.hotelCategory ?? ""}
                    onChange={(event) => updateDay(index, { hotelCategory: event.target.value })}
                    className="input"
                    placeholder="4 Star or similar"
                  />
                </div>
                <div>
                  <label className="label">Hotel name</label>
                  <input
                    value={day.hotelName ?? ""}
                    onChange={(event) => updateDay(index, { hotelName: event.target.value })}
                    className="input"
                    placeholder="Hotel name"
                  />
                </div>
                <div>
                  <label className="label">Transfer / vehicle</label>
                  <input
                    value={day.transfer ?? ""}
                    onChange={(event) => updateDay(index, { transfer: event.target.value })}
                    className="input"
                    placeholder="Private AC sedan"
                  />
                </div>
                <div>
                  <label className="label">Night stay at</label>
                  <input
                    value={day.nightStay ?? ""}
                    onChange={(event) => updateDay(index, { nightStay: event.target.value })}
                    className="input"
                    placeholder="Srinagar"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Places covered</label>
                  <input
                    value={day.places ?? ""}
                    onChange={(event) => updateDay(index, { places: event.target.value })}
                    className="input"
                    placeholder="Dal Lake, Mughal gardens, Shankaracharya Temple"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Activities / places</label>
                  <input
                    value={day.activities ?? ""}
                    onChange={(event) => updateDay(index, { activities: event.target.value })}
                    className="input"
                    placeholder="Shikara ride, Mughal gardens"
                  />
                </div>
              </div>
            </div>
          ))}
          {days.length === 0 ? (
            <p className="text-sm text-slate-500">No days yet. Add the first day.</p>
          ) : null}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Details & SEO</h2>
        <div className="mt-4 grid gap-4">
          <div>
            <label htmlFor="highlights" className="label">
              Highlights (one per line)
            </label>
            <textarea
              id="highlights"
              name="highlights"
              rows={4}
              defaultValue={pkg?.highlights ?? ""}
              className="input"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="inclusions" className="label">
                Inclusions (one per line)
              </label>
              <textarea
                id="inclusions"
                name="inclusions"
                rows={4}
                defaultValue={pkg?.inclusions ?? ""}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="exclusions" className="label">
                Exclusions (one per line)
              </label>
              <textarea
                id="exclusions"
                name="exclusions"
                rows={4}
                defaultValue={pkg?.exclusions ?? ""}
                className="input"
              />
            </div>
          </div>
          <div>
            <label htmlFor="seoTitle" className="label">
              SEO title
            </label>
            <input
              id="seoTitle"
              name="seoTitle"
              defaultValue={pkg?.seoTitle ?? ""}
              className="input"
              maxLength={160}
            />
          </div>
          <div>
            <label htmlFor="seoDescription" className="label">
              SEO description
            </label>
            <textarea
              id="seoDescription"
              name="seoDescription"
              rows={2}
              defaultValue={pkg?.seoDescription ?? ""}
              className="input"
              maxLength={300}
            />
          </div>
        </div>
      </section>

      <div className="flex items-center justify-end gap-3">
        <Link href="/admin/packages" className="btn-outline">
          Cancel
        </Link>
        <SubmitButton />
      </div>
    </form>
  );
}
