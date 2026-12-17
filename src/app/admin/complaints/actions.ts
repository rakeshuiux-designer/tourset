"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";

const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];

export async function updateComplaintAction(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const priority = String(formData.get("priority") ?? "");
  const resolution = String(formData.get("resolution") ?? "").trim();
  if (!id || !STATUSES.includes(status) || !PRIORITIES.includes(priority)) return;

  const complaint = await prisma.complaint.findUnique({ where: { id } });
  if (!complaint) return;

  const closed = status === "RESOLVED" || status === "CLOSED";
  await prisma.complaint.update({
    where: { id },
    data: {
      status,
      priority,
      resolution: resolution || null,
      resolvedAt: closed ? complaint.resolvedAt ?? new Date() : null,
    },
  });

  revalidatePath(`/admin/complaints/${id}`);
  revalidatePath("/admin/complaints");
  revalidatePath("/account/complaints");
}
