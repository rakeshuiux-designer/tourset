"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { saveVendorAction, type VendorFormState } from "@/app/admin/vendors/actions";

export type VendorInput = {
  id: string;
  name: string;
  type: string;
  kind: string | null;
  contactName: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  operatingStates: string | null;
  operatingCities: string | null;
  gstin: string | null;
  paymentTerms: string | null;
  cancellationTerms: string | null;
  rating: number | null;
  notes: string | null;
  active: boolean;
};

const initialState: VendorFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Saving…" : "Save vendor"}
    </button>
  );
}

export function VendorForm({ vendor }: { vendor?: VendorInput }) {
  const [state, formAction] = useActionState(saveVendorAction, initialState);

  return (
    <form action={formAction} className="card space-y-4 p-5">
      {vendor ? <input type="hidden" name="id" value={vendor.id} /> : null}
      {state.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {state.error}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="label">Vendor name *</label>
          <input id="name" name="name" required defaultValue={vendor?.name} className="input" />
        </div>
        <div>
          <label htmlFor="type" className="label">Type</label>
          <select id="type" name="type" defaultValue={vendor?.type ?? "HOTEL"} className="input">
            {["HOTEL", "VEHICLE", "GUIDE", "OTHER"].map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="kind" className="label">Supplier category</label>
          <select id="kind" name="kind" defaultValue={vendor?.kind ?? ""} className="input">
            <option value="">Not specified</option>
            {["DMC", "WHOLESALER", "HOTEL", "VEHICLE", "GUIDE", "RESTAURANT", "ACTIVITY"].map((kind) => (
              <option key={kind}>{kind}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="contactName" className="label">Contact person</label>
          <input id="contactName" name="contactName" defaultValue={vendor?.contactName ?? ""} className="input" />
        </div>
        <div>
          <label htmlFor="phone" className="label">Phone</label>
          <input id="phone" name="phone" defaultValue={vendor?.phone ?? ""} className="input" />
        </div>
        <div>
          <label htmlFor="whatsapp" className="label">WhatsApp</label>
          <input id="whatsapp" name="whatsapp" defaultValue={vendor?.whatsapp ?? ""} className="input" />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" defaultValue={vendor?.email ?? ""} className="input" />
        </div>
        <div>
          <label htmlFor="gstin" className="label">GSTIN</label>
          <input id="gstin" name="gstin" defaultValue={vendor?.gstin ?? ""} className="input" />
        </div>
        <div>
          <label htmlFor="rating" className="label">Internal rating (1-5)</label>
          <input
            id="rating"
            name="rating"
            type="number"
            min={1}
            max={5}
            defaultValue={vendor?.rating ?? ""}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="city" className="label">City</label>
          <input id="city" name="city" defaultValue={vendor?.city ?? ""} className="input" />
        </div>
        <div>
          <label htmlFor="state" className="label">State</label>
          <input id="state" name="state" defaultValue={vendor?.state ?? ""} className="input" />
        </div>
        <div>
          <label htmlFor="operatingStates" className="label">Operating states</label>
          <input id="operatingStates" name="operatingStates" defaultValue={vendor?.operatingStates ?? ""} className="input" placeholder="Kerala, Tamil Nadu" />
        </div>
        <div>
          <label htmlFor="operatingCities" className="label">Operating cities</label>
          <input id="operatingCities" name="operatingCities" defaultValue={vendor?.operatingCities ?? ""} className="input" placeholder="Kochi, Munnar" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="address" className="label">Address</label>
          <input id="address" name="address" defaultValue={vendor?.address ?? ""} className="input" />
        </div>
        <div>
          <label htmlFor="paymentTerms" className="label">Payment terms</label>
          <input id="paymentTerms" name="paymentTerms" defaultValue={vendor?.paymentTerms ?? ""} className="input" placeholder="50% advance, balance before travel" />
        </div>
        <div>
          <label htmlFor="cancellationTerms" className="label">Cancellation terms</label>
          <input id="cancellationTerms" name="cancellationTerms" defaultValue={vendor?.cancellationTerms ?? ""} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="notes" className="label">Notes / negotiated rates</label>
          <textarea id="notes" name="notes" rows={3} defaultValue={vendor?.notes ?? ""} className="input" />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="active" defaultChecked={vendor?.active ?? true} className="h-4 w-4" />
        Active vendor
      </label>

      <div className="flex items-center justify-end gap-3">
        <Link href="/admin/vendors" className="btn-outline">Cancel</Link>
        <SubmitButton />
      </div>
    </form>
  );
}
