import type { Metadata } from "next";
import Link from "next/link";
import { Download, MapPin, ReceiptText, ShieldCheck, Smartphone } from "lucide-react";

export const metadata: Metadata = {
  title: "Android app",
  description:
    "Download the TourSet Android app to manage your trips, itineraries, invoices and support requests from your phone.",
  alternates: { canonical: "/app" },
};

export default function AppPage() {
  const features = [
    { icon: MapPin, title: "Trip details", text: "Your journey, day-wise plan, hotels and contact details." },
    { icon: ReceiptText, title: "Bills on the go", text: "Invoices, payment history and pending balance." },
    { icon: ShieldCheck, title: "Support", text: "Raise complaints and track their resolution." },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="grid items-center gap-10 md:grid-cols-2">
        <div>
          <p className="badge bg-brand-50 text-brand-700">
            <Smartphone size={13} className="mr-1" aria-hidden /> Android only
          </p>
          <h1 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">
            Your trips, in your pocket.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Install the TourSet app to check your bookings, download itineraries and invoices,
            and reach our team while travelling. It works on Android 8 and above.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="/downloads/tourset.apk" download className="btn-primary">
              <Download size={17} aria-hidden /> Download APK
            </a>
            <Link href="/account" className="btn-outline">
              Open my account
            </Link>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Direct install from our website. No Play Store needed.
          </p>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-slate-900">How to install</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm text-slate-600">
            <li>Tap <strong>Download APK</strong> on your Android phone.</li>
            <li>When asked, allow installs from your browser (&quot;Install unknown apps&quot;).</li>
            <li>Open the downloaded file and tap <strong>Install</strong>.</li>
            <li>Sign in with the account you used on the website.</li>
          </ol>
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            Your phone may show a warning because the app is not from the Play Store. You can
            disable that permission after installing.
          </p>
        </div>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-3">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <Icon size={18} aria-hidden />
            </span>
            <h3 className="mt-3 font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 text-sm text-slate-600">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
