"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { DEFAULT_PAX_RULES, DEFAULT_VEHICLE_RULES } from "@/lib/pricing";

const vehicleRuleSchema = z
  .object({
    minPax: z.coerce.number().int().min(1).max(200),
    maxPax: z.coerce.number().int().min(1).max(200),
    vehicleName: z.string().trim().min(2, "Vehicle name is required").max(80),
    capacity: z.coerce.number().int().min(1).max(100),
    luggage: z.string().trim().max(120).optional(),
    sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  })
  .refine((data) => data.maxPax >= data.minPax, {
    message: "Maximum travellers must be greater than minimum",
  });

export async function createVehicleRuleAction(formData: FormData) {
  await requireAdmin();
  const parsed = vehicleRuleSchema.safeParse({
    minPax: formData.get("minPax"),
    maxPax: formData.get("maxPax"),
    vehicleName: formData.get("vehicleName"),
    capacity: formData.get("capacity"),
    luggage: formData.get("luggage") ?? undefined,
    sortOrder: formData.get("sortOrder") ?? 0,
  });
  if (!parsed.success) {
    redirect(`/admin/pricing-rules?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid rule")}`);
  }

  await prisma.vehicleRule.create({
    data: {
      minPax: parsed.data.minPax,
      maxPax: parsed.data.maxPax,
      vehicleName: parsed.data.vehicleName,
      capacity: parsed.data.capacity,
      luggage: parsed.data.luggage?.trim() || null,
      sortOrder: parsed.data.sortOrder,
    },
  });
  revalidatePath("/admin/pricing-rules");
  redirect("/admin/pricing-rules?created=vehicle");
}

export async function loadDefaultVehicleRulesAction() {
  await requireAdmin();
  const count = await prisma.vehicleRule.count();
  if (count === 0) {
    await prisma.vehicleRule.createMany({
      data: DEFAULT_VEHICLE_RULES.map((rule) => ({
        minPax: rule.minPax,
        maxPax: rule.maxPax,
        vehicleName: rule.vehicleName,
        capacity: rule.capacity,
        luggage: rule.luggage ?? null,
        sortOrder: rule.sortOrder,
      })),
    });
  }
  revalidatePath("/admin/pricing-rules");
}

export async function toggleVehicleRuleAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const rule = await prisma.vehicleRule.findUnique({ where: { id } });
  if (!rule) return;
  await prisma.vehicleRule.update({ where: { id }, data: { active: !rule.active } });
  revalidatePath("/admin/pricing-rules");
}

export async function deleteVehicleRuleAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await prisma.vehicleRule.deleteMany({ where: { id } });
  revalidatePath("/admin/pricing-rules");
}

const seasonSchema = z
  .object({
    name: z.string().trim().min(2, "Season name is required").max(80),
    startDate: z.string().trim().min(1),
    endDate: z.string().trim().min(1),
    surchargePercent: z.coerce.number().int().min(0).max(100),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: "End date must be after the start date",
  });

export async function createSeasonAction(formData: FormData) {
  await requireAdmin();
  const parsed = seasonSchema.safeParse({
    name: formData.get("name"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    surchargePercent: formData.get("surchargePercent"),
  });
  if (!parsed.success) {
    redirect(`/admin/pricing-rules?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid season")}`);
  }

  await prisma.seasonSurcharge.create({
    data: {
      name: parsed.data.name,
      startDate: new Date(parsed.data.startDate),
      endDate: new Date(parsed.data.endDate),
      surchargePercent: parsed.data.surchargePercent,
    },
  });
  revalidatePath("/admin/pricing-rules");
  redirect("/admin/pricing-rules?created=season");
}

export async function toggleSeasonAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const season = await prisma.seasonSurcharge.findUnique({ where: { id } });
  if (!season) return;
  await prisma.seasonSurcharge.update({ where: { id }, data: { active: !season.active } });
  revalidatePath("/admin/pricing-rules");
}

export async function deleteSeasonAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await prisma.seasonSurcharge.deleteMany({ where: { id } });
  revalidatePath("/admin/pricing-rules");
}

const paxRuleSchema = z
  .object({
    name: z.string().trim().min(2, "Rule name is required").max(60),
    minAge: z.coerce.number().int().min(0).max(120),
    maxAge: z.coerce.number().int().min(0).max(120),
    chargePercent: z.coerce.number().int().min(0).max(300),
    sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  })
  .refine((data) => data.maxAge >= data.minAge, { message: "Maximum age must be at least the minimum age" });

export async function createPaxRuleAction(formData: FormData) {
  await requireAdmin();
  const parsed = paxRuleSchema.safeParse({
    name: formData.get("name"),
    minAge: formData.get("minAge"),
    maxAge: formData.get("maxAge"),
    chargePercent: formData.get("chargePercent"),
    sortOrder: formData.get("sortOrder") ?? 0,
  });
  if (!parsed.success) {
    redirect(`/admin/pricing-rules?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid age rule")}`);
  }

  await prisma.paxRule.create({
    data: {
      name: parsed.data.name,
      minAge: parsed.data.minAge,
      maxAge: parsed.data.maxAge,
      chargePercent: parsed.data.chargePercent,
      sortOrder: parsed.data.sortOrder,
    },
  });
  revalidatePath("/admin/pricing-rules");
  redirect("/admin/pricing-rules?created=pax");
}

export async function loadDefaultPaxRulesAction() {
  await requireAdmin();
  const count = await prisma.paxRule.count();
  if (count === 0) {
    await prisma.paxRule.createMany({
      data: DEFAULT_PAX_RULES.map((rule) => ({
        name: rule.name,
        minAge: rule.minAge,
        maxAge: rule.maxAge,
        chargePercent: rule.chargePercent,
        sortOrder: rule.sortOrder,
      })),
    });
  }
  revalidatePath("/admin/pricing-rules");
}

export async function togglePaxRuleAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const rule = await prisma.paxRule.findUnique({ where: { id } });
  if (!rule) return;
  await prisma.paxRule.update({ where: { id }, data: { active: !rule.active } });
  revalidatePath("/admin/pricing-rules");
}

export async function deletePaxRuleAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await prisma.paxRule.deleteMany({ where: { id } });
  revalidatePath("/admin/pricing-rules");
}
