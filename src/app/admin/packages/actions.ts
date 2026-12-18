"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { saveImage } from "@/lib/storage";

export type PackageFormState = { error?: string };

const daySchema = z.object({
  dayNumber: z.number().int().min(1),
  title: z.string().trim().min(1),
  description: z.string().trim().optional(),
  meals: z.string().trim().optional(),
  hotelCategory: z.string().trim().optional(),
  hotelName: z.string().trim().optional(),
  transfer: z.string().trim().optional(),
  places: z.string().trim().optional(),
  nightStay: z.string().trim().optional(),
  activities: z.string().trim().optional(),
});

const packageSchema = z.object({
  title: z.string().trim().min(3, "Title is required").max(160),
  slug: z.string().trim().max(160).optional(),
  state: z.string().trim().min(2, "State is required").max(80),
  location: z.string().trim().min(2, "Location is required").max(160),
  summary: z.string().trim().max(300).optional(),
  description: z.string().trim().max(8000).optional(),
  highlights: z.string().trim().max(4000).optional(),
  inclusions: z.string().trim().max(4000).optional(),
  exclusions: z.string().trim().max(4000).optional(),
  durationDays: z.coerce.number().int().min(1).max(60),
  durationNights: z.coerce.number().int().min(0).max(60),
  basePrice: z.coerce.number().int().min(0).max(100_000_000),
  priceNote: z.string().trim().max(200).optional(),
  discountPercent: z.coerce.number().int().min(0).max(90).optional(),
  route: z.string().trim().max(300).optional(),
  themes: z.string().trim().max(300).optional(),
  packageType: z.enum(["FIT", "GROUP"]).default("FIT"),
  hotelCategory: z.string().trim().max(20).optional(),
  flightIncluded: z.boolean(),
  category: z.string().trim().max(60).optional(),
  coverImage: z.string().trim().max(500).optional(),
  seoTitle: z.string().trim().max(160).optional(),
  seoDescription: z.string().trim().max(300).optional(),
  featured: z.boolean(),
  published: z.boolean(),
});

function emptyToNull(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function parseDays(raw: FormDataEntryValue | null) {
  try {
    const parsed = JSON.parse(String(raw ?? "[]"));
    return z.array(daySchema).parse(parsed);
  } catch {
    return [];
  }
}

export async function savePackageAction(
  _prev: PackageFormState,
  formData: FormData,
): Promise<PackageFormState> {
  const user = await requireStaff();

  const parsed = packageSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug"),
    state: formData.get("state"),
    location: formData.get("location"),
    summary: formData.get("summary"),
    description: formData.get("description"),
    highlights: formData.get("highlights"),
    inclusions: formData.get("inclusions"),
    exclusions: formData.get("exclusions"),
    durationDays: formData.get("durationDays"),
    durationNights: formData.get("durationNights"),
    basePrice: formData.get("basePrice") ?? 0,
    priceNote: formData.get("priceNote"),
    discountPercent: formData.get("discountPercent") ?? 0,
    route: formData.get("route"),
    themes: formData.get("themes"),
    packageType: formData.get("packageType") ?? "FIT",
    hotelCategory: formData.get("hotelCategory"),
    flightIncluded: formData.get("flightIncluded") === "on",
    category: formData.get("category"),
    coverImage: formData.get("coverImage"),
    seoTitle: formData.get("seoTitle"),
    seoDescription: formData.get("seoDescription"),
    featured: formData.get("featured") === "on",
    published: formData.get("published") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form" };
  }

  const data = parsed.data;
  const id = String(formData.get("id") ?? "");
  const slug = slugify(data.slug || data.title);
  if (!slug) return { error: "Could not create a slug from the title" };

  const conflict = await prisma.package.findUnique({ where: { slug } });
  if (conflict && conflict.id !== id) {
    return { error: "That slug is already used by another package." };
  }

  const days = parseDays(formData.get("days"));

  const coverFile = formData.get("coverFile");
  let coverImage = data.coverImage;
  if (coverFile instanceof File && coverFile.size > 0) {
    try {
      coverImage = await saveImage(coverFile, "uploads/packages");
    } catch (error) {
      return { error: error instanceof Error ? error.message : "Image upload failed" };
    }
  }

  const payload = {
    title: data.title,
    slug,
    state: data.state,
    location: data.location,
    summary: emptyToNull(data.summary),
    description: emptyToNull(data.description),
    highlights: emptyToNull(data.highlights),
    inclusions: emptyToNull(data.inclusions),
    exclusions: emptyToNull(data.exclusions),
    durationDays: data.durationDays,
    durationNights: data.durationNights,
    basePrice: data.basePrice,
    priceNote: emptyToNull(data.priceNote),
    discountPercent: data.discountPercent ?? 0,
    route: emptyToNull(data.route),
    themes: emptyToNull(data.themes),
    packageType: data.packageType,
    hotelCategory: emptyToNull(data.hotelCategory),
    flightIncluded: data.flightIncluded,
    features: (() => {
      const allowed = ["Meals", "Transfer", "Sightseeing", "Hotel"];
      const selected = formData.getAll("features").map(String).filter((f) => allowed.includes(f));
      return selected.length ? selected.join(",") : null;
    })(),
    category: emptyToNull(data.category),
    coverImage: emptyToNull(coverImage),
    seoTitle: emptyToNull(data.seoTitle),
    seoDescription: emptyToNull(data.seoDescription),
    featured: data.featured,
    published: data.published,
  };

  const dayPayload = days.map((day, index) => ({
    dayNumber: index + 1,
    title: day.title,
    description: emptyToNull(day.description),
    meals: emptyToNull(day.meals),
    hotelCategory: emptyToNull(day.hotelCategory),
    hotelName: emptyToNull(day.hotelName),
    transfer: emptyToNull(day.transfer),
    places: emptyToNull(day.places),
    nightStay: emptyToNull(day.nightStay),
    activities: emptyToNull(day.activities),
  }));

  if (id) {
    await prisma.package.update({
      where: { id },
      data: {
        ...payload,
        days: { deleteMany: {}, create: dayPayload },
      },
    });
  } else {
    await prisma.package.create({
      data: {
        ...payload,
        createdById: user.id,
        days: { create: dayPayload },
      },
    });
  }

  revalidatePath("/admin/packages");
  revalidatePath("/packages");
  revalidatePath(`/packages/${slug}`);
  revalidatePath("/");
  redirect("/admin/packages");
}

export async function deletePackageAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const pkg = await prisma.package.findUnique({ where: { id }, select: { slug: true } });
  await prisma.package.delete({ where: { id } });

  revalidatePath("/admin/packages");
  revalidatePath("/packages");
  if (pkg) revalidatePath(`/packages/${pkg.slug}`);
  revalidatePath("/");
  redirect("/admin/packages");
}
