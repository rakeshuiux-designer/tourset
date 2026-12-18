"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, requireStaff } from "@/lib/auth";

export type VendorFormState = { error?: string };

const vendorSchema = z.object({
  name: z.string().trim().min(2, "Vendor name is required").max(120),
  type: z.enum(["HOTEL", "VEHICLE", "GUIDE", "OTHER"]),
  kind: z.string().trim().max(40).optional(),
  contactName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  whatsapp: z.string().trim().max(30).optional(),
  email: z.string().trim().max(120).optional(),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  operatingStates: z.string().trim().max(200).optional(),
  operatingCities: z.string().trim().max(200).optional(),
  gstin: z.string().trim().max(30).optional(),
  paymentTerms: z.string().trim().max(300).optional(),
  cancellationTerms: z.string().trim().max(300).optional(),
  rating: z.string().trim().optional(),
  notes: z.string().trim().max(2000).optional(),
  active: z.boolean(),
});

function emptyToNull(value?: string) {
  return value?.trim() ? value.trim() : null;
}

function optionalInt(value?: string) {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

export async function saveVendorAction(
  _prev: VendorFormState,
  formData: FormData,
): Promise<VendorFormState> {
  await requireStaff();

  const parsed = vendorSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    kind: formData.get("kind"),
    contactName: formData.get("contactName"),
    phone: formData.get("phone"),
    whatsapp: formData.get("whatsapp"),
    email: formData.get("email"),
    address: formData.get("address"),
    city: formData.get("city"),
    state: formData.get("state"),
    operatingStates: formData.get("operatingStates"),
    operatingCities: formData.get("operatingCities"),
    gstin: formData.get("gstin"),
    paymentTerms: formData.get("paymentTerms"),
    cancellationTerms: formData.get("cancellationTerms"),
    rating: formData.get("rating"),
    notes: formData.get("notes"),
    active: formData.get("active") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form" };
  }

  const data = parsed.data;
  const id = String(formData.get("id") ?? "");
  const payload = {
    name: data.name,
    type: data.type,
    kind: emptyToNull(data.kind),
    contactName: emptyToNull(data.contactName),
    phone: emptyToNull(data.phone),
    whatsapp: emptyToNull(data.whatsapp),
    email: emptyToNull(data.email),
    address: emptyToNull(data.address),
    city: emptyToNull(data.city),
    state: emptyToNull(data.state),
    operatingStates: emptyToNull(data.operatingStates),
    operatingCities: emptyToNull(data.operatingCities),
    gstin: emptyToNull(data.gstin),
    paymentTerms: emptyToNull(data.paymentTerms),
    cancellationTerms: emptyToNull(data.cancellationTerms),
    rating: optionalInt(data.rating),
    notes: emptyToNull(data.notes),
    active: data.active,
  };

  if (id) {
    await prisma.vendor.update({ where: { id }, data: payload });
  } else {
    await prisma.vendor.create({ data: payload });
  }

  revalidatePath("/admin/vendors");
  redirect("/admin/vendors");
}

export async function deleteVendorAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await prisma.vendor.delete({ where: { id } });
  revalidatePath("/admin/vendors");
  redirect("/admin/vendors");
}

const rateSchema = z.object({
  vendorId: z.string().min(1),
  serviceType: z.enum(["HOTEL", "VEHICLE", "MEAL", "GUIDE", "ACTIVITY", "PACKAGE", "OTHER"]),
  name: z.string().trim().min(2, "Rate name is required").max(120),
  destination: z.string().trim().max(120).optional(),
  category: z.string().trim().max(60).optional(),
  unit: z.enum(["PER_NIGHT", "PER_DAY", "PER_KM", "PER_PERSON", "PACKAGE"]).default("PER_PERSON"),
  rate: z.coerce.number().int().min(0, "Rate must be 0 or more"),
  season: z.string().trim().max(60).optional(),
  validFrom: z.string().trim().optional(),
  validTo: z.string().trim().optional(),
  roomCategory: z.string().trim().max(60).optional(),
  occupancy: z.string().trim().max(30).optional(),
  extraBedRate: z.string().trim().optional(),
  childRate: z.string().trim().optional(),
  mealIncluded: z.boolean(),
  capacity: z.string().trim().optional(),
  ac: z.boolean(),
  perKmRate: z.string().trim().optional(),
  driverAllowance: z.string().trim().optional(),
  tollParking: z.string().trim().optional(),
  minKm: z.string().trim().optional(),
  extraKmRate: z.string().trim().optional(),
  inclusions: z.string().trim().max(1000).optional(),
  notes: z.string().trim().max(1000).optional(),
});

function toDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function createSupplierRateAction(formData: FormData) {
  await requireStaff();

  const vendorId = String(formData.get("vendorId") ?? "");
  const parsed = rateSchema.safeParse({
    vendorId,
    serviceType: formData.get("serviceType"),
    name: formData.get("name"),
    destination: formData.get("destination"),
    category: formData.get("category"),
    unit: formData.get("unit"),
    rate: formData.get("rate"),
    season: formData.get("season"),
    validFrom: formData.get("validFrom"),
    validTo: formData.get("validTo"),
    roomCategory: formData.get("roomCategory"),
    occupancy: formData.get("occupancy"),
    extraBedRate: formData.get("extraBedRate"),
    childRate: formData.get("childRate"),
    mealIncluded: formData.get("mealIncluded") === "on",
    capacity: formData.get("capacity"),
    ac: formData.get("ac") === "on",
    perKmRate: formData.get("perKmRate"),
    driverAllowance: formData.get("driverAllowance"),
    tollParking: formData.get("tollParking"),
    minKm: formData.get("minKm"),
    extraKmRate: formData.get("extraKmRate"),
    inclusions: formData.get("inclusions"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    redirect(`/admin/vendors/${vendorId}?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid rate")}`);
  }

  const data = parsed.data;
  await prisma.supplierRate.create({
    data: {
      vendorId: data.vendorId,
      serviceType: data.serviceType,
      name: data.name,
      destination: emptyToNull(data.destination),
      category: emptyToNull(data.category),
      unit: data.unit,
      rate: data.rate,
      season: emptyToNull(data.season),
      validFrom: toDate(data.validFrom),
      validTo: toDate(data.validTo),
      roomCategory: emptyToNull(data.roomCategory),
      occupancy: emptyToNull(data.occupancy),
      extraBedRate: optionalInt(data.extraBedRate),
      childRate: optionalInt(data.childRate),
      mealIncluded: data.mealIncluded,
      capacity: optionalInt(data.capacity),
      ac: data.ac,
      perKmRate: optionalInt(data.perKmRate),
      driverAllowance: optionalInt(data.driverAllowance),
      tollParking: optionalInt(data.tollParking),
      minKm: optionalInt(data.minKm),
      extraKmRate: optionalInt(data.extraKmRate),
      inclusions: emptyToNull(data.inclusions),
      notes: emptyToNull(data.notes),
    },
  });

  revalidatePath(`/admin/vendors/${vendorId}`);
  redirect(`/admin/vendors/${vendorId}?rate=1`);
}

export async function toggleSupplierRateAction(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id") ?? "");
  const vendorId = String(formData.get("vendorId") ?? "");
  const rate = await prisma.supplierRate.findUnique({ where: { id } });
  if (!rate) return;

  await prisma.supplierRate.update({ where: { id }, data: { active: !rate.active } });
  revalidatePath(`/admin/vendors/${vendorId}`);
}

export async function deleteSupplierRateAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const vendorId = String(formData.get("vendorId") ?? "");

  await prisma.supplierRate.deleteMany({ where: { id } });
  revalidatePath(`/admin/vendors/${vendorId}`);
}
