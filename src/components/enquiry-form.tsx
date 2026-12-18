"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createEnquiryAction, type EnquiryState } from "@/app/(site)/enquiry/actions";

const initialState: EnquiryState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full sm:w-auto" disabled={pending}>
      {pending ? "Sending…" : "Send enquiry"}
    </button>
  );
}

type EnquiryFormProps = {
  packages?: { id: string; title: string }[];
  defaultPackageId?: string;
  defaultDestination?: string;
  defaultMessage?: string;
};

export function EnquiryForm({
  packages = [],
  defaultPackageId,
  defaultDestination,
  defaultMessage,
}: EnquiryFormProps) {
  const [state, formAction] = useActionState(createEnquiryAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {state.error}
        </p>
      ) : null}

      {packages.length > 0 ? (
        <div>
          <label htmlFor="packageId" className="label">
            Interested package (optional)
          </label>
          <select id="packageId" name="packageId" defaultValue={defaultPackageId ?? ""} className="input">
            <option value="">Custom trip / not sure yet</option>
            {packages.map((pkg) => (
              <option key={pkg.id} value={pkg.id}>
                {pkg.title}
              </option>
            ))}
          </select>
        </div>
      ) : defaultPackageId ? (
        <input type="hidden" name="packageId" value={defaultPackageId} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="label">
            Full name *
          </label>
          <input id="name" name="name" required className="input" autoComplete="name" />
        </div>
        <div>
          <label htmlFor="phone" className="label">
            Phone / WhatsApp *
          </label>
          <input id="phone" name="phone" type="tel" required className="input" autoComplete="tel" />
        </div>
        <div>
          <label htmlFor="whatsapp" className="label">
            WhatsApp number
          </label>
          <input id="whatsapp" name="whatsapp" type="tel" className="input" autoComplete="tel" />
        </div>
        <div>
          <label htmlFor="email" className="label">
            Email *
          </label>
          <input id="email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <div>
          <label htmlFor="destination" className="label">
            Destination *
          </label>
          <input
            id="destination"
            name="destination"
            required
            className="input"
            defaultValue={defaultDestination}
            placeholder="e.g. Kashmir, Kerala…"
          />
        </div>
        <div>
          <label htmlFor="travelDate" className="label">
            Travel date
          </label>
          <input id="travelDate" name="travelDate" type="date" className="input" />
        </div>
        <div>
          <label htmlFor="endDate" className="label">
            Return date
          </label>
          <input id="endDate" name="endDate" type="date" className="input" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="adults" className="label">
              Adults
            </label>
            <input id="adults" name="adults" type="number" min={1} max={40} defaultValue={2} className="input" />
          </div>
          <div>
            <label htmlFor="children" className="label">
              Children
            </label>
            <input id="children" name="children" type="number" min={0} max={20} defaultValue={0} className="input" />
          </div>
        </div>
        <div>
          <label htmlFor="childrenAges" className="label">
            Children ages
          </label>
          <input id="childrenAges" name="childrenAges" className="input" placeholder="e.g. 4, 8" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="rooms" className="label">
              Rooms
            </label>
            <input id="rooms" name="rooms" type="number" min={1} max={20} defaultValue={1} className="input" />
          </div>
          <div>
            <label htmlFor="infants" className="label">
              Infants
            </label>
            <input id="infants" name="infants" type="number" min={0} max={10} defaultValue={0} className="input" />
          </div>
        </div>
        <div>
          <label htmlFor="budgetMin" className="label">
            Budget from (per person)
          </label>
          <input id="budgetMin" name="budgetMin" inputMode="numeric" placeholder="₹ 15,000" className="input" />
        </div>
        <div>
          <label htmlFor="budgetMax" className="label">
            Budget up to (per person)
          </label>
          <input id="budgetMax" name="budgetMax" inputMode="numeric" placeholder="₹ 40,000" className="input" />
        </div>
        <div>
          <label htmlFor="totalBudget" className="label">
            Total budget
          </label>
          <input id="totalBudget" name="totalBudget" inputMode="numeric" placeholder="₹ 1,00,000" className="input" />
        </div>
        <div>
          <label htmlFor="pickupLocation" className="label">
            Pickup location
          </label>
          <input id="pickupLocation" name="pickupLocation" className="input" placeholder="Airport / railway station" />
        </div>
        <div>
          <label htmlFor="dropLocation" className="label">
            Drop location
          </label>
          <input id="dropLocation" name="dropLocation" className="input" placeholder="Airport / railway station" />
        </div>
        <div>
          <label htmlFor="hotelPreference" className="label">
            Hotel preference
          </label>
          <select id="hotelPreference" name="hotelPreference" className="input" defaultValue="">
            <option value="">Let us suggest</option>
            <option value="3_STAR">3 Star</option>
            <option value="4_STAR">4 Star</option>
            <option value="5_STAR">5 Star</option>
            <option value="MIXED">Mix of categories</option>
          </select>
        </div>
        <div>
          <label htmlFor="mealPlan" className="label">
            Meal plan
          </label>
          <select id="mealPlan" name="mealPlan" className="input" defaultValue="">
            <option value="">Let us suggest</option>
            <option value="EP">Room only (EP)</option>
            <option value="CP">Breakfast (CP)</option>
            <option value="MAP">Breakfast + dinner (MAP)</option>
            <option value="AP">All meals (AP)</option>
          </select>
        </div>
        <div>
          <label htmlFor="vehiclePreference" className="label">
            Vehicle
          </label>
          <select id="vehiclePreference" name="vehiclePreference" className="input" defaultValue="">
            <option value="">Let us suggest</option>
            <option value="Sedan">Sedan (up to 4)</option>
            <option value="SUV">SUV (up to 6)</option>
            <option value="Tempo Traveller">Tempo Traveller (7-14)</option>
            <option value="Bus">Bus (15+)</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="message" className="label">
          Tell us more
        </label>
        <textarea
          id="message"
          name="message"
          rows={4}
          className="input"
          defaultValue={defaultMessage}
          placeholder="Places you want to cover, special requests, honeymoon/family trip…"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          We usually respond within one working day. Your details are used only to plan your trip.
        </p>
        <SubmitButton />
      </div>
    </form>
  );
}
