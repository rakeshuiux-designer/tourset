"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { ENQUIRY_STATUSES } from "@/lib/enquiry";
import { nextReference } from "@/lib/counter";
import {
  DEFAULT_PAX_RULES,
  DEFAULT_VEHICLE_RULES,
  calculateCosting,
  calculatePaxCharges,
  calculateRoomCost,
  seasonSurchargePercentFor,
  suggestVehicle,
} from "@/lib/pricing";
import { buildQuotationSnapshot } from "@/lib/quotation";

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
  description: z.string().trim().nullish(),
  breakfast: z.boolean().default(false),
  lunch: z.boolean().default(false),
  dinner: z.boolean().default(false),
  hotelName: z.string().trim().nullish(),
  hotelCategory: z.string().trim().nullish(),
  vehicle: z.string().trim().nullish(),
  guide: z.string().trim().nullish(),
  places: z.string().trim().nullish(),
  overnightStay: z.string().trim().nullish(),
});

const itemSchema = z.object({
  type: z.string().trim().min(1),
  description: z.string().trim().min(1),
  quantity: z.number().int().min(1),
  cost: z.number().min(0).default(0),
  unitPrice: z.number().min(0),
  coveredByRoom: z.boolean().default(false),
});

const itinerarySchema = z.object({
  title: z.string().trim().min(3, "Title is required").max(160),
  versionName: z.string().trim().min(1).max(40),
  validUntil: z.string().trim().optional(),
  notes: z.string().trim().max(3000).optional(),
  terms: z.string().trim().max(5000).optional(),
  marginType: z.enum(["PERCENT", "FIXED"]).default("PERCENT"),
  marginValue: z.coerce.number().min(0).max(1_000_000).default(0),
  discountAmount: z.coerce.number().min(0).max(100_000_000).default(0),
  taxPercent: z.coerce.number().min(0).max(50).default(0),
  vehicleType: z.string().trim().max(100).optional(),
  adultRate: z.coerce.number().min(0).max(100_000_000).default(0),
  childAges: z.string().trim().max(200).optional(),
  infants: z.coerce.number().int().min(0).max(20).default(0),
  vehicleCount: z.coerce.number().int().min(1).max(50).default(1),
  vehicleRate: z.coerce.number().min(0).max(100_000_000).default(0),
});

const roomSchema = z.object({
  roomType: z.string().trim().min(1),
  occupancy: z.string().trim().nullish(),
  rooms: z.number().int().min(1),
  nights: z.number().int().min(1),
  ratePerNight: z.number().min(0),
  extraBeds: z.number().int().min(0).default(0),
  extraBedRate: z.number().min(0).default(0),
  mealPlan: z.string().trim().nullish(),
  mealIncluded: z.boolean().default(false),
  notes: z.string().trim().nullish(),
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

  const [vehicleRules, quotationRef] = await Promise.all([
    prisma.vehicleRule.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    nextReference("QTN"),
  ]);
  const rules = vehicleRules.length ? vehicleRules : DEFAULT_VEHICLE_RULES;
  const pax = enquiry.adults + enquiry.children;
  const suggestion = suggestVehicle(pax, rules);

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
      quotationRef,
      paxAdults: enquiry.adults,
      paxChildren: enquiry.children,
      rooms: enquiry.rooms,
      vehicleType: suggestion.label,
      vehicleCount: suggestion.count,
      marginType: "PERCENT",
      marginValue: 20,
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
  if (existing.status === "ACCEPTED" || existing.customerStatus === "ACCEPTED") {
    return { error: "This quotation was accepted by the customer and is locked. Create a new version instead." };
  }

  const parsed = itinerarySchema.safeParse({
    title: formData.get("title"),
    versionName: formData.get("versionName"),
    validUntil: formData.get("validUntil"),
    notes: formData.get("notes"),
    terms: formData.get("terms"),
    marginType: formData.get("marginType") ?? "PERCENT",
    marginValue: formData.get("marginValue") ?? 0,
    discountAmount: formData.get("discountAmount") ?? 0,
    taxPercent: formData.get("taxPercent") ?? 0,
    vehicleType: formData.get("vehicleType"),
    adultRate: formData.get("adultRate") ?? 0,
    childAges: formData.get("childAges"),
    infants: formData.get("infants") ?? 0,
    vehicleCount: formData.get("vehicleCount") ?? 1,
    vehicleRate: formData.get("vehicleRate") ?? 0,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form" };
  }

  let days: z.infer<typeof daySchema>[] = [];
  let items: z.infer<typeof itemSchema>[] = [];
  let roomLines: z.infer<typeof roomSchema>[] = [];
  try {
    days = z.array(daySchema).parse(parseJsonArray(formData.get("days")));
    items = z.array(itemSchema).parse(parseJsonArray(formData.get("items")));
    roomLines = z.array(roomSchema).parse(parseJsonArray(formData.get("rooms")));
  } catch {
    return { error: "Some day, price or room rows are incomplete. Check the required fields." };
  }

  const [enquiry, seasons, paxRuleRows] = await Promise.all([
    prisma.enquiry.findUnique({ where: { id: enquiryId }, select: { travelDate: true } }),
    prisma.seasonSurcharge.findMany({ where: { active: true } }),
    prisma.paxRule.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const seasonPercent = seasonSurchargePercentFor(enquiry?.travelDate ?? null, seasons);

  const paxRules = paxRuleRows.length ? paxRuleRows : DEFAULT_PAX_RULES;
  const childAgeList = (parsed.data.childAges ?? "")
    .split(",")
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isFinite(value) && value >= 0);

  const roomCost = calculateRoomCost(roomLines);
  const paxCharges = calculatePaxCharges({
    adultRate: parsed.data.adultRate,
    childAges: childAgeList,
    infants: parsed.data.infants,
    rules: paxRules,
  });
  const extraSupplierCost =
    roomCost + paxCharges.total + parsed.data.vehicleCount * parsed.data.vehicleRate;

  // Meals already covered by a room rate are excluded from costing.
  const costableItems = items.filter((item) => !item.coveredByRoom);

  const costing = calculateCosting(costableItems, {
    marginType: parsed.data.marginType,
    marginValue: parsed.data.marginValue,
    discountAmount: parsed.data.discountAmount,
    taxPercent: parsed.data.taxPercent,
    seasonSurchargePercent: seasonPercent,
    extraSupplierCost,
  });
  const validUntil = parsed.data.validUntil ? new Date(parsed.data.validUntil) : null;

  await prisma.itinerary.update({
    where: { id },
    data: {
      title: parsed.data.title,
      versionName: parsed.data.versionName,
      validUntil: validUntil && !Number.isNaN(validUntil.getTime()) ? validUntil : null,
      notes: emptyToNull(parsed.data.notes),
      terms: emptyToNull(parsed.data.terms),
      vehicleType: emptyToNull(parsed.data.vehicleType),
      supplierCost: costing.supplierCost,
      marginType: parsed.data.marginType,
      marginValue: parsed.data.marginValue,
      discountAmount: costing.discountAmount,
      seasonSurcharge: costing.seasonSurcharge,
      taxPercent: parsed.data.taxPercent,
      taxAmount: costing.taxAmount,
      sellingPrice: costing.sellingPrice,
      totalPrice: costing.sellingPrice,
      adultRate: parsed.data.adultRate,
      roomCost,
      paxCost: paxCharges.total,
      childAges: emptyToNull(parsed.data.childAges),
      infants: parsed.data.infants,
      vehicleCount: parsed.data.vehicleCount,
      vehicleRate: parsed.data.vehicleRate,
      roomLines: {
        deleteMany: {},
        create: roomLines.map((room) => ({
          roomType: room.roomType,
          occupancy: emptyToNull(room.occupancy),
          rooms: room.rooms,
          nights: room.nights,
          ratePerNight: Math.round(room.ratePerNight),
          extraBeds: room.extraBeds,
          extraBedRate: Math.round(room.extraBedRate),
          mealPlan: emptyToNull(room.mealPlan),
          mealIncluded: room.mealIncluded,
          notes: emptyToNull(room.notes),
        })),
      },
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
          cost: Math.round(item.cost),
          unitPrice: Math.round(item.unitPrice),
          amount: Math.round(item.quantity * item.unitPrice),
          coveredByRoom: item.coveredByRoom,
        })),
      },
    },
  });

  revalidatePath(`/admin/enquiries/${enquiryId}`);
  revalidatePath(`/admin/enquiries/${enquiryId}/itineraries/${id}`);
  return { success: "Itinerary saved." };
}

export async function addRateToItineraryAction(formData: FormData) {
  await requireStaff();
  const itineraryId = String(formData.get("itineraryId") ?? "");
  const enquiryId = String(formData.get("enquiryId") ?? "");
  const rateId = String(formData.get("rateId") ?? "");
  if (!itineraryId || !enquiryId || !rateId) return;

  const [itinerary, rate] = await Promise.all([
    prisma.itinerary.findFirst({
      where: { id: itineraryId, enquiryId },
      select: { id: true, status: true, customerStatus: true },
    }),
    prisma.supplierRate.findUnique({
      where: { id: rateId },
      include: { vendor: { select: { name: true } } },
    }),
  ]);
  if (!itinerary || !rate || !rate.active) return;
  if (itinerary.status === "ACCEPTED" || itinerary.customerStatus === "ACCEPTED") return;

  const typeMap: Record<string, string> = {
    HOTEL: "HOTEL",
    VEHICLE: "TRANSPORT",
    MEAL: "MEAL",
    GUIDE: "GUIDE",
    ACTIVITY: "ACTIVITY",
    PACKAGE: "OTHER",
    OTHER: "OTHER",
  };

  await prisma.itineraryItem.create({
    data: {
      itineraryId,
      type: typeMap[rate.serviceType] ?? "OTHER",
      description: `${rate.vendor.name} - ${rate.name}`,
      quantity: 1,
      cost: rate.rate,
      unitPrice: rate.rate,
      amount: rate.rate,
      vendorId: rate.vendorId,
      supplierRateId: rate.id,
    },
  });

  revalidatePath(`/admin/enquiries/${enquiryId}/itineraries/${itineraryId}`);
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

  const itinerary = await prisma.itinerary.findFirst({ where: { id, enquiryId } });
  if (itinerary?.status === "ACCEPTED" || itinerary?.customerStatus === "ACCEPTED") {
    return;
  }

  await prisma.itinerary.deleteMany({ where: { id, enquiryId } });
  revalidatePath(`/admin/enquiries/${enquiryId}`);
  redirect(`/admin/enquiries/${enquiryId}`);
}

export async function sendQuotationAction(formData: FormData) {
  const user = await requireStaff();
  const id = String(formData.get("id") ?? "");
  const enquiryId = String(formData.get("enquiryId") ?? "");
  if (!id || !enquiryId) return;

  const itinerary = await prisma.itinerary.findFirst({
    where: { id, enquiryId },
    include: {
      enquiry: { select: { travelDate: true } },
      days: { orderBy: { dayNumber: "asc" } },
      items: { orderBy: { id: "asc" } },
      versions: { orderBy: { version: "desc" }, take: 1 },
      roomLines: {
        select: {
          roomType: true,
          occupancy: true,
          rooms: true,
          nights: true,
          mealPlan: true,
          mealIncluded: true,
        },
      },
    },
  });

  if (!itinerary) return;
  if (itinerary.status === "ACCEPTED" || itinerary.customerStatus === "ACCEPTED") return;
  if (itinerary.items.length === 0) {
    redirect(`/admin/enquiries/${enquiryId}/itineraries/${id}?error=${encodeURIComponent("Add at least one price item before sending.")}`);
  }
  if (itinerary.validUntil && itinerary.validUntil < new Date()) {
    redirect(`/admin/enquiries/${enquiryId}/itineraries/${id}?error=${encodeURIComponent("The validity date is in the past. Update it before sending.")}`);
  }

  const version = (itinerary.versions[0]?.version ?? 0) + 1;
  const snapshot = buildQuotationSnapshot(itinerary, { sentAt: new Date().toISOString() });

  await prisma.$transaction([
    prisma.quotationVersion.create({
      data: {
        itineraryId: itinerary.id,
        version,
        sellingPrice: itinerary.sellingPrice,
        snapshot,
        note: String(formData.get("note") ?? "") || null,
        createdById: user.id,
      },
    }),
    prisma.itinerary.update({
      where: { id: itinerary.id },
      data: {
        status: "SENT",
        sentAt: new Date(),
        customerStatus: "PENDING",
        customerComment: null,
        counterofferAmount: null,
        respondedAt: null,
      },
    }),
    prisma.quotationMessage.create({
      data: {
        itineraryId: itinerary.id,
        authorId: user.id,
        authorRole: "STAFF",
        message: `Quotation version ${version} sent to customer.`,
      },
    }),
  ]);

  revalidatePath(`/admin/enquiries/${enquiryId}`);
  revalidatePath(`/admin/enquiries/${enquiryId}/itineraries/${id}`);
  redirect(`/admin/enquiries/${enquiryId}/itineraries/${id}?sent=${version}`);
}
