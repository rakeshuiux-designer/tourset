"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { STAFF_ROLES } from "@/lib/roles";

const staffSchema = z.object({
  name: z.string().trim().min(2, "Enter the staff member's name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  role: z.enum(STAFF_ROLES),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export async function createStaffAction(formData: FormData) {
  await requireAdmin();

  const parsed = staffSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    redirect(`/admin/team?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid details")}`);
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    redirect(`/admin/team?error=${encodeURIComponent("A user with this email already exists")}`);
  }

  await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      role: parsed.data.role,
      passwordHash: await hashPassword(parsed.data.password),
    },
  });

  revalidatePath("/admin/team");
  redirect("/admin/team?created=1");
}

export async function toggleStaffActiveAction(formData: FormData) {
  const current = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id || id === current.id) return;

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role === "CUSTOMER") return;

  await prisma.user.update({ where: { id }, data: { active: !user.active } });
  revalidatePath("/admin/team");
}

export async function resetStaffPasswordAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const password = String(formData.get("password") ?? "");

  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    redirect(`/admin/team?error=${encodeURIComponent("Password must be 8+ characters with a letter and a number")}`);
  }

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role === "CUSTOMER") {
    redirect(`/admin/team?error=${encodeURIComponent("Staff member not found")}`);
  }

  await prisma.user.update({
    where: { id },
    data: { passwordHash: await hashPassword(password) },
  });
  revalidatePath("/admin/team");
  redirect("/admin/team?reset=1");
}
