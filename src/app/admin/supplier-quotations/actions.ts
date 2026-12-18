"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { readDocumentFile } from "@/lib/storage";

const quotationSchema = z.object({
  enquiryId: z.string().min(1),
  vendorId: z.string().min(1),
  reference: z.string().trim().max(120).optional(),
  totalAmount: z.coerce.number().int().min(0),
  validUntil: z.string().trim().optional(),
  notes: z.string().trim().max(2000).optional(),
  itemDescription: z.string().trim().max(300).optional(),
});

const STATUSES = ["RECEIVED", "SELECTED", "REJECTED", "EXPIRED"];

function toDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function createSupplierQuotationAction(formData: FormData) {
  const user = await requireStaff();
  const enquiryId = String(formData.get("enquiryId") ?? "");

  const parsed = quotationSchema.safeParse({
    enquiryId,
    vendorId: formData.get("vendorId"),
    reference: formData.get("reference"),
    totalAmount: formData.get("totalAmount"),
    validUntil: formData.get("validUntil"),
    notes: formData.get("notes"),
    itemDescription: formData.get("itemDescription"),
  });

  if (!parsed.success) {
    redirect(`/admin/enquiries/${enquiryId}?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid quotation")}`);
  }

  const data = parsed.data;
  let document: { fileName: string; contentType: string; data: Uint8Array<ArrayBuffer> } | null = null;
  const file = formData.get("document");
  if (file instanceof File && file.size > 0) {
    try {
      const stored = await readDocumentFile(file);
      document = { fileName: file.name, ...stored };
    } catch (error) {
      redirect(
        `/admin/enquiries/${enquiryId}?error=${encodeURIComponent(
          error instanceof Error ? error.message : "Document upload failed",
        )}`,
      );
    }
  }

  await prisma.supplierQuotation.create({
    data: {
      vendorId: data.vendorId,
      enquiryId: data.enquiryId,
      reference: data.reference?.trim() || null,
      totalAmount: data.totalAmount,
      validUntil: toDate(data.validUntil),
      notes: data.notes?.trim() || null,
      createdById: user.id,
      ...(data.itemDescription
        ? {
            items: {
              create: [
                {
                  description: data.itemDescription,
                  quantity: 1,
                  rate: data.totalAmount,
                  amount: data.totalAmount,
                },
              ],
            },
          }
        : {}),
      ...(document
        ? {
            documents: {
              create: [
                {
                  type: "QUOTATION",
                  fileName: document.fileName,
                  contentType: document.contentType,
                  content: document.data,
                  uploadedById: user.id,
                },
              ],
            },
          }
        : {}),
    },
  });

  revalidatePath(`/admin/enquiries/${enquiryId}`);
  redirect(`/admin/enquiries/${enquiryId}`);
}

export async function updateSupplierQuotationStatusAction(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !STATUSES.includes(status)) return;

  const quotation = await prisma.supplierQuotation.findUnique({ where: { id } });
  if (!quotation) return;

  await prisma.$transaction([
    prisma.supplierQuotation.update({ where: { id }, data: { status } }),
    ...(status === "SELECTED" && quotation.enquiryId
      ? [
          prisma.supplierQuotation.updateMany({
            where: { enquiryId: quotation.enquiryId, id: { not: id }, status: "RECEIVED" },
            data: { status: "REJECTED" },
          }),
        ]
      : []),
  ]);

  if (quotation.enquiryId) {
    revalidatePath(`/admin/enquiries/${quotation.enquiryId}`);
  }
}

export async function deleteSupplierQuotationAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const enquiryId = String(formData.get("enquiryId") ?? "");
  if (!id) return;

  await prisma.supplierQuotation.deleteMany({ where: { id } });
  if (enquiryId) revalidatePath(`/admin/enquiries/${enquiryId}`);
}
