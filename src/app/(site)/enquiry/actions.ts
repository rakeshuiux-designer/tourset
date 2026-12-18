"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { nextReference } from "@/lib/counter";

export type EnquiryState = { error?: string };

const enquirySchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(20),
  whatsapp: z.string().trim().max(20).optional(),
  destination: z.string().trim().min(2, "Where would you like to go?").max(120),
  travelDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  adults: z.coerce.number().int().min(1).max(40),
  children: z.coerce.number().int().min(0).max(20),
  childrenAges: z.string().trim().max(100).optional(),
  infants: z.coerce.number().int().min(0).max(10).optional(),
  rooms: z.coerce.number().int().min(1).max(20).optional(),
  budgetMin: z.string().trim().optional(),
  budgetMax: z.string().trim().optional(),
  totalBudget: z.string().trim().optional(),
  hotelPreference: z.string().trim().optional(),
  mealPlan: z.string().trim().optional(),
  vehiclePreference: z.string().trim().optional(),
  pickupLocation: z.string().trim().max(120).optional(),
  dropLocation: z.string().trim().max(120).optional(),
  message: z.string().trim().max(2000).optional(),
  packageId: z.string().trim().optional(),
});

function optionalInt(value?: string) {
  if (!value) return null;
  const parsed = Number(value.replace(/[^\d]/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export async function createEnquiryAction(
  _prev: EnquiryState,
  formData: FormData,
): Promise<EnquiryState> {
  const parsed = enquirySchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    whatsapp: formData.get("whatsapp") ?? undefined,
    destination: formData.get("destination"),
    travelDate: formData.get("travelDate") ?? undefined,
    endDate: formData.get("endDate") ?? undefined,
    adults: formData.get("adults") ?? 2,
    children: formData.get("children") ?? 0,
    childrenAges: formData.get("childrenAges") ?? undefined,
    infants: formData.get("infants") ?? 0,
    rooms: formData.get("rooms") ?? 1,
    budgetMin: formData.get("budgetMin") ?? undefined,
    budgetMax: formData.get("budgetMax") ?? undefined,
    totalBudget: formData.get("totalBudget") ?? undefined,
    hotelPreference: formData.get("hotelPreference") ?? undefined,
    mealPlan: formData.get("mealPlan") ?? undefined,
    vehiclePreference: formData.get("vehiclePreference") ?? undefined,
    pickupLocation: formData.get("pickupLocation") ?? undefined,
    dropLocation: formData.get("dropLocation") ?? undefined,
    message: formData.get("message") ?? undefined,
    packageId: formData.get("packageId") ?? undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form" };
  }

  const data = parsed.data;
  const user = await getCurrentUser();
  const reference = await nextReference("ENQ");

  const travelDate = data.travelDate ? new Date(data.travelDate) : null;
  const endDate = data.endDate ? new Date(data.endDate) : null;

  await prisma.enquiry.create({
    data: {
      reference,
      name: data.name,
      email: data.email,
      phone: data.phone,
      whatsapp: data.whatsapp || null,
      destination: data.destination,
      travelDate: travelDate && !Number.isNaN(travelDate.getTime()) ? travelDate : null,
      endDate: endDate && !Number.isNaN(endDate.getTime()) ? endDate : null,
      adults: data.adults,
      children: data.children,
      childrenAges: data.childrenAges || null,
      infants: data.infants ?? 0,
      rooms: data.rooms ?? 1,
      budgetMin: optionalInt(data.budgetMin),
      budgetMax: optionalInt(data.budgetMax),
      totalBudget: optionalInt(data.totalBudget),
      hotelPreference: data.hotelPreference || null,
      mealPlan: data.mealPlan || null,
      vehiclePreference: data.vehiclePreference || null,
      pickupLocation: data.pickupLocation || null,
      dropLocation: data.dropLocation || null,
      message: data.message || null,
      packageId: data.packageId || null,
      customerId: user?.role === "CUSTOMER" ? user.id : null,
      source: "WEBSITE",
    },
  });

  redirect(`/enquiry/success?ref=${encodeURIComponent(reference)}`);
}
