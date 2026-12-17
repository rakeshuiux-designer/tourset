import Link from "next/link";
import { CalendarDays, Car, Eye, Hotel, MapPin, Phone, Utensils } from "lucide-react";
import { formatINR } from "@/lib/utils";

type PackageCardProps = {
  slug: string;
  title: string;
  state: string;
  location: string;
  summary: string | null;
  coverImage: string | null;
  durationDays: number;
  durationNights: number;
  basePrice: number;
  discountPercent?: number | null;
  route?: string | null;
  features?: string | null;
  phone?: string;
};

const FEATURE_META: Record<string, { icon: typeof Utensils; label: string }> = {
  Meals: { icon: Utensils, label: "Meals" },
  Transfer: { icon: Car, label: "Transfer" },
  Sightseeing: { icon: Eye, label: "Sightseeing" },
  Hotel: { icon: Hotel, label: "Hotel" },
};

export function FeatureIcons({ features, className }: { features?: string | null; className?: string }) {
  const list = (features ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => FEATURE_META[item]);

  if (list.length === 0) return null;

  return (
    <div className={`grid grid-cols-4 gap-1 border-y border-slate-100 py-2 ${className ?? ""}`}>
      {list.map((item) => {
        const { icon: Icon, label } = FEATURE_META[item];
        return (
          <span key={item} className="flex flex-col items-center gap-0.5 text-[10px] text-slate-500">
            <Icon size={16} aria-hidden />
            {label}
          </span>
        );
      })}
    </div>
  );
}

export function PackageCard(pkg: PackageCardProps) {
  return (
    <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-brand-700 to-brand-900">
        <Link href={`/packages/${pkg.slug}`} aria-label={pkg.title}>
          {pkg.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pkg.coverImage}
              alt={pkg.title}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-brand-100">
              <MapPin size={40} aria-hidden />
            </span>
          )}
        </Link>
        {pkg.discountPercent && pkg.discountPercent > 0 ? (
          <span className="absolute left-0 top-3 bg-amber-500 px-3 py-1 text-xs font-bold text-white">
            {pkg.discountPercent}% Off
          </span>
        ) : null}
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-slate-900/80 px-3 py-2 text-xs font-semibold text-white">
          <span className="flex items-center gap-1">
            <CalendarDays size={13} aria-hidden /> {pkg.durationNights} Nights / {pkg.durationDays} Days
          </span>
          <span>
            {pkg.basePrice > 0 ? formatINR(pkg.basePrice) : "On request"}
            {pkg.basePrice > 0 ? <span className="font-normal text-slate-300">/-</span> : null}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-semibold text-slate-900">
          <Link href={`/packages/${pkg.slug}`} className="hover:text-brand-700">
            {pkg.title}
          </Link>
        </h3>
        <p className="mt-1 flex items-start gap-1 text-xs text-slate-500">
          <MapPin size={13} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            <span className="font-medium text-slate-600">Location: </span>
            <span className="text-brand-700">{pkg.route || pkg.location}</span>
          </span>
        </p>

        <FeatureIcons features={pkg.features} className="mt-3" />

        <div className="mt-auto flex gap-2 pt-4">
          <a
            href={pkg.phone ? `tel:${pkg.phone.replace(/\s+/g, "")}` : "/contact"}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-2 py-2 text-xs font-semibold text-slate-800 transition hover:border-brand-600 hover:text-brand-700"
          >
            <Phone size={13} aria-hidden /> Call to Expert
          </a>
          <Link
            href={`/enquiry?package=${pkg.slug}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-700 px-2 py-2 text-xs font-semibold text-white transition hover:bg-brand-800"
          >
            Get a Quote
          </Link>
        </div>
      </div>
    </article>
  );
}
