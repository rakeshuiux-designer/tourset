import { Award, Headset, Star } from "lucide-react";

const items = [
  { icon: Headset, title: "24/7 Support", text: "Help while you travel, any time" },
  { icon: Award, title: "4+ Years of Travel Experience", text: "Serving travellers since 2022" },
  { icon: Star, title: "4.9 Star Google Review", text: "Rated by our happy travellers" },
];

export function TrustStrip() {
  return (
    <section aria-label="Why travellers trust us" className="border-b border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6 sm:grid-cols-3">
        {items.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <Icon size={19} aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">{title}</span>
              <span className="block text-xs text-slate-500">{text}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
