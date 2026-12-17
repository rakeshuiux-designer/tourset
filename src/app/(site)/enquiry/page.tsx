import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { EnquiryForm } from "@/components/enquiry-form";

export const metadata: Metadata = {
  title: "Plan your trip",
  description:
    "Tell us your destination, dates, group size and budget. Our travel team will prepare a personalised itinerary with hotels, meals, vehicle and guide.",
  alternates: { canonical: "/enquiry" },
};

export default async function EnquiryPage({
  searchParams,
}: {
  searchParams: Promise<{ package?: string; destination?: string }>;
}) {
  const params = await searchParams;
  const [packages, selected] = await Promise.all([
    prisma.package.findMany({
      where: { published: true },
      orderBy: { title: "asc" },
      select: { id: true, title: true },
    }),
    params.package
      ? prisma.package.findFirst({
          where: { slug: params.package, published: true },
          select: { id: true, title: true, location: true },
        })
      : Promise.resolve(null),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-slate-900">Plan your trip</h1>
      <p className="mt-2 text-sm text-slate-600">
        Share a few details and our team will prepare a complete itinerary for you. No payment is
        needed to get a quote.
      </p>

      <div className="card mt-6 p-5 sm:p-8">
        <EnquiryForm
          packages={packages}
          defaultPackageId={selected?.id}
          defaultDestination={selected?.location ?? params.destination}
        />
      </div>
    </div>
  );
}
