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
  contactName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().max(120).optional(),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(2000).optional(),
  active: z.boolean(),
});

function emptyToNull(value?: string) {
  return value?.trim() ? value.trim() : null;
}

export async function saveVendorAction(
  _prev: VendorFormState,
  formData: FormData,
): Promise<VendorFormState> {
  await requireStaff();

  const parsed = vendorSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    contactName: formData.get("contactName"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    address: formData.get("address"),
    city: formData.get("city"),
    state: formData.get("state"),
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
    contactName: emptyToNull(data.contactName),
    phone: emptyToNull(data.phone),
    email: emptyToNull(data.email),
    address: emptyToNull(data.address),
    city: emptyToNull(data.city),
    state: emptyToNull(data.state),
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
