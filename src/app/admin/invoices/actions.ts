"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";

const INVOICE_STATUSES = ["DRAFT", "SENT", "PARTIAL", "PAID", "OVERDUE", "CANCELLED"];

export async function updateInvoiceStatusAction(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !INVOICE_STATUSES.includes(status)) return;

  await prisma.invoice.update({ where: { id }, data: { status } });
  revalidatePath(`/admin/invoices/${id}`);
  revalidatePath("/admin/invoices");
}
