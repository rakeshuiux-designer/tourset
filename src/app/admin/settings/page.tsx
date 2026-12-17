import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { saveSettingsAction } from "./actions";

export const metadata = { title: "Settings" };

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireAdmin();
  const [settings, params] = await Promise.all([getSettings(), searchParams]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Company branding, contact details, payment information and invoice defaults.
        </p>
      </div>

      {params.saved ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Settings saved. The website and PDFs use them immediately.
        </p>
      ) : null}

      <form action={saveSettingsAction} className="space-y-6">
        <section className="card p-5">
          <h2 className="font-semibold text-slate-900">Company & contact</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="company_name" className="label">Company name</label>
              <input id="company_name" name="company_name" defaultValue={settings.company_name} className="input" />
            </div>
            <div>
              <label htmlFor="tagline" className="label">Tagline</label>
              <input id="tagline" name="tagline" defaultValue={settings.tagline} className="input" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="address" className="label">Office address</label>
              <input id="address" name="address" defaultValue={settings.address} className="input" />
            </div>
            <div>
              <label htmlFor="phone" className="label">Phone</label>
              <input id="phone" name="phone" defaultValue={settings.phone} className="input" />
            </div>
            <div>
              <label htmlFor="email" className="label">Email</label>
              <input id="email" name="email" type="email" defaultValue={settings.email} className="input" />
            </div>
            <div>
              <label htmlFor="whatsapp" className="label">WhatsApp number</label>
              <input id="whatsapp" name="whatsapp" defaultValue={settings.whatsapp} className="input" placeholder="+91…" />
            </div>
            <div>
              <label htmlFor="gstin" className="label">GSTIN (printed on invoices)</label>
              <input id="gstin" name="gstin" defaultValue={settings.gstin} className="input" />
            </div>
            <div>
              <label htmlFor="agent_id" className="label">Travel agent ID</label>
              <input id="agent_id" name="agent_id" defaultValue={settings.agent_id} className="input" />
            </div>
            <div>
              <label htmlFor="agent_regions" className="label">Authorised regions</label>
              <input id="agent_regions" name="agent_regions" defaultValue={settings.agent_regions} className="input" />
            </div>
            <div>
              <label htmlFor="branch_head" className="label">Branch head</label>
              <input id="branch_head" name="branch_head" defaultValue={settings.branch_head} className="input" />
            </div>
            <div>
              <label htmlFor="company_role" className="label">Company role line</label>
              <input id="company_role" name="company_role" defaultValue={settings.company_role} className="input" />
            </div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold text-slate-900">Social links</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="instagram" className="label">Instagram URL</label>
              <input id="instagram" name="instagram" defaultValue={settings.instagram} className="input" />
            </div>
            <div>
              <label htmlFor="facebook" className="label">Facebook URL</label>
              <input id="facebook" name="facebook" defaultValue={settings.facebook} className="input" />
            </div>
            <div>
              <label htmlFor="youtube" className="label">YouTube URL</label>
              <input id="youtube" name="youtube" defaultValue={settings.youtube} className="input" />
            </div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold text-slate-900">Payments & invoicing</h2>
          <p className="mt-1 text-xs text-slate-500">
            Printed on invoices and itineraries, and used to build the UPI QR code.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="bank_name" className="label">Bank name</label>
              <input id="bank_name" name="bank_name" defaultValue={settings.bank_name} className="input" />
            </div>
            <div>
              <label htmlFor="bank_account_name" className="label">Account holder name</label>
              <input id="bank_account_name" name="bank_account_name" defaultValue={settings.bank_account_name} className="input" />
            </div>
            <div>
              <label htmlFor="bank_account_number" className="label">Account number</label>
              <input id="bank_account_number" name="bank_account_number" defaultValue={settings.bank_account_number} className="input" />
            </div>
            <div>
              <label htmlFor="bank_ifsc" className="label">IFSC</label>
              <input id="bank_ifsc" name="bank_ifsc" defaultValue={settings.bank_ifsc} className="input" />
            </div>
            <div>
              <label htmlFor="upi_id" className="label">UPI ID</label>
              <input id="upi_id" name="upi_id" defaultValue={settings.upi_id} className="input" placeholder="company@upi" />
            </div>
            <div>
              <label htmlFor="invoice_prefix" className="label">Invoice prefix</label>
              <input id="invoice_prefix" name="invoice_prefix" defaultValue={settings.invoice_prefix} className="input" placeholder="INV" />
            </div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold text-slate-900">Default terms</h2>
          <div className="mt-4">
            <label htmlFor="terms" className="label">Terms & conditions printed on documents</label>
            <textarea id="terms" name="terms" rows={5} defaultValue={settings.terms} className="input" />
          </div>
        </section>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary">Save settings</button>
        </div>
      </form>
    </div>
  );
}
