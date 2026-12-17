"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { ENQUIRY_STATUSES } from "@/lib/enquiry";

export type ActionState = { error?: string; success?: string };

export async function updateEnquiryStatusAction(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !ENQUIRY_STATUSES.includes(status as (typeof ENQUIRY_STATUSES)[number])) return;

  await prisma.enquiry.update({ where: { id }, data: { status } });
  revalidatePath(`/admin/enquiries/${id}`);
  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");
}

const daySchema = z.object({
  dayNumber: z.number().int().min(1),
  title: z.string().trim().min(1),
  description: z.string().trim().optional(),
  breakfast: z.boolean().default(false),
  lunch: z.boolean().default(false),
  dinner: z.boolean().default(false),
  hotelName: z.string().trim().optional(),
  hotelCategory: z.string().trim().optional(),
  vehicle: z.string().trim().optional(),
  guide: z.string().trim().optional(),
  places: z.string().trim().optional(),
  overnightStay: z.string().trim().optional(),
});

const itemSchema = z.object({
  type: z.string().trim().min(1),
  description: z.string().trim().min(1),
  quantity: z.number().int().min(1),
  unitPrice: z.number().min(0),
});

const itinerarySchema = z.object({
  title: z.string().trim().min(3, "Title is required").max(160),
  versionName: z.string().trim().min(1).max(40),
  validUntil: z.string().trim().optional(),
  notes: z.string().trim().max(3000).optional(),
  terms: z.string().trim().max(5000).optional(),
});

const VERSION_NAMES = ["Budget", "Standard", "Premium", "Luxury", "Custom"];

function emptyToNull(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function parseJsonArray(raw: FormDataEntryValue | null) {
  try {
    const parsed = JSON.parse(String(raw ?? "[]"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function createItineraryAction(formData: FormData) {
  const user = await requireStaff();
  const enquiryId = String(formData.get("enquiryId") ?? "");
  if (!enquiryId) redirect("/admin/enquiries");

  const enquiry = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
    include: { package: { include: { days: { orderBy: { dayNumber: "asc" } } } } },
  });
  if (!enquiry) redirect("/admin/enquiries");

  const requested = String(formData.get("versionName") ?? "Standard");
  const versionName = VERSION_NAMES.includes(requested) ? requested : "Standard";

  const templateDays = enquiry.package?.days.length
    ? enquiry.package.days.map((day) => ({
        dayNumber: day.dayNumber,
        title: day.title,
        description: day.description,
        breakfast: day.meals?.toLowerCase().includes("breakfast") ?? false,
        lunch: day.meals?.toLowerCase().includes("lunch") ?? false,
        dinner: day.meals?.toLowerCase().includes("dinner") ?? false,
        hotelCategory: day.hotelCategory,
        places: null as string | null,
      }))
    : [
        {
          dayNumber: 1,
          title: "Day 1",
          description: null as string | null,
          breakfast: false,
          lunch: false,
          dinner: false,
          hotelCategory: null as string | null,
          places: null as string | null,
        },
      ];

  const itinerary = await prisma.itinerary.create({
    data: {
      enquiryId,
      createdById: user.id,
      title: `${enquiry.destination} trip – ${versionName}`,
      versionName,
      days: {
        create: templateDays.map((day) => ({
          dayNumber: day.dayNumber,
          title: day.title,
          description: day.description ?? null,
          breakfast: day.breakfast,
          lunch: day.lunch,
          dinner: day.dinner,
          hotelCategory: day.hotelCategory ?? null,
          places: day.places ?? null,
        })),
      },
    },
  });

  revalidatePath(`/admin/enquiries/${enquiryId}`);
  redirect(`/admin/enquiries/${enquiryId}/itineraries/${itinerary.id}`);
}

export async function saveItineraryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff();

  const id = String(formData.get("id") ?? "");
  const enquiryId = String(formData.get("enquiryId") ?? "");
  if (!id || !enquiryId) return { error: "Missing itinerary" };

  const existing = await prisma.itinerary.findFirst({ where: { id, enquiryId } });
  if (!existing) return { error: "Itinerary not found" };

  const parsed = itinerarySchema.safeParse({
    title: formData.get("title"),
    versionName: formData.get("versionName"),
    validUntil: formData.get("validUntil"),
    notes: formData.get("notes"),
    terms: formData.get("terms"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form" };
  }

  let days: z.infer<typeof daySchema>[] = [];
  let items: z.infer<typeof itemSchema>[] = [];
  try {
    days = z.array(daySchema).parse(parseJsonArray(formData.get("days")));
    items = z.array(itemSchema).parse(parseJsonArray(formData.get("items")));
  } catch {
    return { error: "Some day or price rows are incomplete. Check titles and descriptions." };
  }

  const totalPrice = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const validUntil = parsed.data.validUntil ? new Date(parsed.data.validUntil) : null;

  await prisma.itinerary.update({
    where: { id },
    data: {
      title: parsed.data.title,
      versionName: parsed.data.versionName,
      validUntil: validUntil && !Number.isNaN(validUntil.getTime()) ? validUntil : null,
      notes: emptyToNull(parsed.data.notes),
      terms: emptyToNull(parsed.data.terms),
      totalPrice,
      days: {
        deleteMany: {},
        create: days.map((day, index) => ({
          dayNumber: index + 1,
          title: day.title,
          description: emptyToNull(day.description),
          breakfast: day.breakfast,
          lunch: day.lunch,
          dinner: day.dinner,
          hotelName: emptyToNull(day.hotelName),
          hotelCategory: emptyToNull(day.hotelCategory),
          vehicle: emptyToNull(day.vehicle),
          guide: emptyToNull(day.guide),
          places: emptyToNull(day.places),
          overnightStay: emptyToNull(day.overnightStay),
        })),
      },
      items: {
        deleteMany: {},
        create: items.map((item) => ({
          type: item.type,
          description: item.description,
          quantity: item.quantity,
          unitPrice: Math.round(item.unitPrice),
          amount: Math.round(item.quantity * item.unitPrice),
        })),
      },
    },
  });

  revalidatePath(`/admin/enquiries/${enquiryId}`);
  revalidatePath(`/admin/enquiries/${enquiryId}/itineraries/${id}`);
  return { success: "Itinerary saved." };
}

export async function setFinalItineraryAction(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id") ?? "");
  const enquiryId = String(formData.get("enquiryId") ?? "");
  if (!id || !enquiryId) return;

  const itinerary = await prisma.itinerary.findFirst({ where: { id, enquiryId } });
  if (!itinerary) return;

  await prisma.$transaction([
    prisma.itinerary.updateMany({ where: { enquiryId }, data: { isFinal: false } }),
    prisma.itinerary.update({ where: { id }, data: { isFinal: true, status: "SENT" } }),
  ]);

  revalidatePath(`/admin/enquiries/${enquiryId}`);
  revalidatePath(`/admin/enquiries/${enquiryId}/itineraries/${id}`);
}

export async function deleteItineraryAction(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id") ?? "");
  const enquiryId = String(formData.get("enquiryId") ?? "");
  if (!id || !enquiryId) return;

  await prisma.itinerary.deleteMany({ where: { id, enquiryId } });
  revalidatePath(`/admin/enquiries/${enquiryId}`);
  redirect(`/admin/enquiries/${enquiryId}`);
}
