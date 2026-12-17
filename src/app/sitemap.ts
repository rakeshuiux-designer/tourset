import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

  let packages: { slug: string; updatedAt: Date }[] = [];
  try {
    packages = await prisma.package.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true },
    });
  } catch {
    packages = [];
  }

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/packages`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/enquiry`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/app`, changeFrequency: "monthly", priority: 0.5 },
  ];

  return [
    ...staticPages,
    ...packages.map((pkg) => ({
      url: `${base}/packages/${pkg.slug}`,
      lastModified: pkg.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
