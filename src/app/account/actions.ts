"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { nextReference } from "@/lib/counter";

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

const complaintSchema = z.object({
  subject: z.string().trim().min(5, "Subject is too short").max(160),
  description: z.string().trim().min(10, "Please describe the issue").max(4000),
  category: z.string().trim().max(60).optional(),
  bookingId: z.string().trim().optional(),
});

export async function createComplaintAction(formData: FormData) {
  const user = await requireUser();
  const parsed = complaintSchema.safeParse({
    subject: formData.get("subject"),
    description: formData.get("description"),
    category: formData.get("category") ?? undefined,
    bookingId: formData.get("bookingId") ?? undefined,
  });

  if (!parsed.success) {
    fail("/account/complaints", parsed.error.issues[0]?.message ?? "Please check the form");
  }

  let bookingId: string | null = null;
  if (parsed.data.bookingId) {
    const booking = await prisma.booking.findFirst({
      where: { id: parsed.data.bookingId, customerId: user.id },
      select: { id: true },
    });
    bookingId = booking?.id ?? null;
  }

  const ticketNo = await nextReference("CMP");
  await prisma.complaint.create({
    data: {
      ticketNo,
      customerId: user.id,
      bookingId,
      subject: parsed.data.subject,
      description: parsed.data.description,
      category: parsed.data.category?.trim() || null,
    },
  });

  revalidatePath("/account/complaints");
  revalidatePath("/admin/complaints");
  redirect("/account/complaints?created=1");
}

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().min(10, "Please write a few words").max(2000),
  bookingId: z.string().trim().optional(),
});

export async function createReviewAction(formData: FormData) {
  const user = await requireUser();
  const parsed = reviewSchema.safeParse({
    rating: formData.get("rating"),
    title: formData.get("title") ?? undefined,
    comment: formData.get("comment"),
    bookingId: formData.get("bookingId") ?? undefined,
  });

  if (!parsed.success) {
    fail("/account/reviews", parsed.error.issues[0]?.message ?? "Please check the form");
  }

  let bookingId: string | null = null;
  let packageId: string | null = null;
  if (parsed.data.bookingId) {
    const booking = await prisma.booking.findFirst({
      where: { id: parsed.data.bookingId, customerId: user.id },
      include: { enquiry: { select: { packageId: true } } },
    });
    if (booking) {
      bookingId = booking.id;
      packageId = booking.enquiry?.packageId ?? null;
    }
  }

  await prisma.review.create({
    data: {
      customerId: user.id,
      bookingId,
      packageId,
      rating: parsed.data.rating,
      title: parsed.data.title?.trim() || null,
      comment: parsed.data.comment,
      status: "PENDING",
    },
  });

  revalidatePath("/account/reviews");
  revalidatePath("/admin/reviews");
  redirect("/account/reviews?created=1");
}

export async function updateProfileAction(formData: FormData) {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  if (name.length < 2 || name.length > 80) {
    fail("/account/profile", "Enter a valid name");
  }
  if (phone && phone.length > 20) {
    fail("/account/profile", "Enter a valid phone number");
  }

  await prisma.user.update({ where: { id: user.id }, data: { name, phone: phone || null } });
  revalidatePath("/account/profile");
  redirect("/account/profile?saved=1");
}

export async function changePasswordAction(formData: FormData) {
  const user = await requireUser();
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (next.length < 8 || !/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) {
    fail("/account/profile", "New password must be 8+ characters with a letter and a number");
  }
  if (next !== confirm) {
    fail("/account/profile", "New passwords do not match");
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser || !(await verifyPassword(current, dbUser.passwordHash))) {
    fail("/account/profile", "Current password is incorrect");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(next) },
  });
  redirect("/account/profile?password=1");
}
