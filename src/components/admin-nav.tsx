"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarCheck,
  CreditCard,
  Inbox,
  LayoutDashboard,
  MessageSquareWarning,
  Package,
  ReceiptText,
  Settings,
  SlidersHorizontal,
  Star,
  Users,
  UsersRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/packages", label: "Packages", icon: Package },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/admin/invoices", label: "Invoices", icon: ReceiptText },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/vendors", label: "Vendors", icon: Building2 },
  { href: "/admin/complaints", label: "Complaints", icon: MessageSquareWarning },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/pricing-rules", label: "Pricing rules", icon: SlidersHorizontal, adminOnly: true },
  { href: "/admin/team", label: "Team", icon: UsersRound, adminOnly: true },
  { href: "/admin/settings", label: "Settings", icon: Settings, adminOnly: true },
];

export function AdminNav({ compact = false, isAdmin = false }: { compact?: boolean; isAdmin?: boolean }) {
  const pathname = usePathname();
  const visible = items.filter((item) => !item.adminOnly || isAdmin);

  return (
    <nav
      aria-label="Admin"
      className={cn(
        compact ? "flex gap-1 overflow-x-auto pb-1" : "space-y-1",
      )}
    >
      {visible.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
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
