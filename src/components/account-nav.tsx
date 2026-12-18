"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, CreditCard, FileText, LayoutDashboard, MessageSquareWarning, Star, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/trips", label: "My trips", icon: CalendarCheck },
  { href: "/account/quotations", label: "Quotations", icon: FileText },
  { href: "/account/invoices", label: "Invoices & payments", icon: CreditCard },
  { href: "/account/complaints", label: "Complaints", icon: MessageSquareWarning },
  { href: "/account/reviews", label: "Reviews", icon: Star },
  { href: "/account/profile", label: "Profile", icon: UserRound },
];

export function AccountNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Account" className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === "/account" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
              active
                ? "bg-brand-700 text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
            )}
          >
            <Icon size={16} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
