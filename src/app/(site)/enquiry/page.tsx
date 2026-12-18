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
  searchParams: Promise<{ package?: string; destination?: string; mode?: string }>;
}) {
  const params = await searchParams;
  const customize = params.mode === "customize";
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

      {customize ? (
        <div className="mt-4 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-800">
          You are customising a package. Tell us what to change - hotel category, vehicle, dates,
          number of travellers, meals, extra sightseeing, extra nights or pickup location - and our
          team will send a revised plan and price.
        </div>
      ) : null}

      <div className="card mt-6 p-5 sm:p-8">
        <EnquiryForm
          packages={packages}
          defaultPackageId={selected?.id}
          defaultDestination={selected?.location ?? params.destination}
          defaultMessage={
            customize
              ? "I would like to customise this package. Changes needed (hotel category / vehicle / dates / passengers / extra sightseeing / meals / extra nights / pickup location):\n"
              : undefined
          }
        />
      </div>
    </div>
  );
}
