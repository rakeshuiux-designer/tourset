import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { getSettings } from "@/lib/settings";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const name = settings.company_name;
  const description = `${name} — ${settings.tagline}. Handcrafted tour packages, custom itineraries and honeymoon, family and group holidays across India.`;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${name} | Tour Packages & Custom Holidays in India`,
      template: `%s | ${name}`,
    },
    description,
    keywords: [
      "India tour packages",
      "travel agency",
      "custom itinerary",
      "Kashmir tour",
      "Kerala tour",
      "Rajasthan tour",
    ],
    openGraph: {
      type: "website",
      siteName: name,
      title: `${name} | Tour Packages & Custom Holidays in India`,
      description,
    },
    twitter: { card: "summary_large_image" },
    robots: { index: true, follow: true },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
