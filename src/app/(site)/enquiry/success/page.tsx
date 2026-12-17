import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Enquiry sent",
  robots: { index: false, follow: false },
};

export default async function EnquirySuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <CheckCircle2 size={28} aria-hidden />
      </span>
      <h1 className="mt-5 text-3xl font-bold text-slate-900">Thank you!</h1>
      <p className="mt-3 text-slate-600">
        Your enquiry has been received
        {params.ref ? (
          <>
            {" "}
            with reference <strong className="text-slate-900">{params.ref}</strong>
          </>
        ) : null}
        . Our travel team will get back to you within one working day with a suggested itinerary.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/packages" className="btn-primary">
          Browse packages
        </Link>
        <Link href="/" className="btn-outline">
          Back to home
        </Link>
      </div>
    </div>
  );
}
