import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Talk to our travel team for a custom tour package, itinerary or booking help. Phone, email and office address.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const settings = await getSettings();

  const cards = [
    { icon: Phone, label: "Phone", value: settings.phone, href: `tel:${settings.phone.replace(/\s+/g, "")}` },
    { icon: Mail, label: "Email", value: settings.email, href: `mailto:${settings.email}` },
    ...(settings.whatsapp
      ? [
          {
            icon: MessageCircle,
            label: "WhatsApp",
            value: settings.whatsapp,
            href: `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`,
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-bold text-slate-900">Contact us</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        Planning a trip or have a question about a booking? Reach out and our team will help.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          {cards.map(({ icon: Icon, label, value, href }) => (
            <a key={label} href={href} className="card flex items-center gap-4 p-4 transition hover:shadow-md">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <Icon size={18} aria-hidden />
              </span>
              <span>
                <span className="block text-xs text-slate-500">{label}</span>
                <span className="block text-sm font-semibold text-slate-900">{value}</span>
              </span>
            </a>
          ))}
          <div className="card flex items-start gap-4 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <ShieldCheck size={18} aria-hidden />
            </span>
            <span>
              <span className="block text-xs text-slate-500">Authorised travel agent</span>
              <span className="block text-sm font-semibold text-slate-900">
                {settings.company_role} for {settings.agent_regions}
              </span>
              <span className="block text-xs text-slate-500">
                Agent ID: {settings.agent_id} · Branch head: {settings.branch_head}
              </span>
            </span>
          </div>
          <div className="card flex items-start gap-4 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <MapPin size={18} aria-hidden />
            </span>
            <span>
              <span className="block text-xs text-slate-500">Office</span>
              <span className="block text-sm font-semibold text-slate-900">{settings.address}</span>
            </span>
          </div>
        </div>

        <div className="card flex flex-col justify-between bg-brand-800 p-6 text-white">
          <div>
            <h2 className="text-xl font-bold">Get a free itinerary</h2>
            <p className="mt-2 text-sm text-brand-100">
              Tell us your destination, dates and budget. We will prepare hotel, meal and vehicle
              options and send you a PDF itinerary.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/enquiry" className="btn bg-white text-brand-800 hover:bg-brand-50">
              Send an enquiry
            </Link>
            <Link href="/packages" className="btn border border-white/40 text-white hover:bg-white/10">
              Browse packages
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
