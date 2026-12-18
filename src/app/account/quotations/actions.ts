"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { calculateCosting, seasonSurchargePercentFor } from "@/lib/pricing";
import { buildQuotationSnapshot } from "@/lib/quotation";

function fail(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

async function loadOwned(id: string, userId: string) {
  return prisma.itinerary.findFirst({
    where: { id, enquiry: { customerId: userId } },
    include: {
      enquiry: { select: { customerId: true, travelDate: true, reference: true } },
      days: { orderBy: { dayNumber: "asc" } },
      items: { orderBy: { id: "asc" } },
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
      versions: { orderBy: { version: "desc" }, take: 1 },
    },
  });
}

export async function acceptQuotationAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const back = `/account/quotations/${id}`;

  const quotation = await loadOwned(id, user.id);
  if (!quotation) fail("/account/quotations", "Quotation not found");
  if (quotation.customerStatus !== "PENDING") {
    fail(back, "This quotation already has a response.");
  }
  if (quotation.status !== "SENT") fail(back, "This quotation is not open for acceptance.");
  if (quotation.validUntil && quotation.validUntil < new Date()) {
    fail(back, "This quotation has expired. Please request a fresh quote.");
  }

  const latest = quotation.versions[0];
  if (!latest) fail(back, "No sent version was found for this quotation.");
  if (latest.sellingPrice !== quotation.sellingPrice) {
    fail(back, "The quotation was revised. Please review the latest version.");
  }

  const seasons = await prisma.seasonSurcharge.findMany({ where: { active: true } });
  const seasonPercent = seasonSurchargePercentFor(quotation.enquiry.travelDate, seasons);
  const extraSupplierCost =
    quotation.roomCost + quotation.paxCost + quotation.vehicleCount * quotation.vehicleRate;
  const verified = calculateCosting(
    quotation.items.map((item) => ({
      quantity: item.quantity,
      cost: item.cost,
      unitPrice: item.unitPrice,
    })),
    {
      marginType: quotation.marginType,
      marginValue: quotation.marginValue,
      discountAmount: quotation.discountAmount,
      taxPercent: quotation.taxPercent,
      seasonSurchargePercent: seasonPercent,
      extraSupplierCost,
    },
  );

  if (verified.sellingPrice !== quotation.sellingPrice) {
    fail(back, "The quotation total could not be verified. Please contact support.");
  }

  const snapshot = buildQuotationSnapshot(quotation, {
    acceptedAt: new Date().toISOString(),
    acceptedBy: user.id,
    version: latest.version,
  });

  const result = await prisma.itinerary.updateMany({
    where: { id, customerStatus: "PENDING", status: "SENT" },
    data: {
      customerStatus: "ACCEPTED",
      status: "ACCEPTED",
      isFinal: true,
      respondedAt: new Date(),
      snapshot,
    },
  });

  if (result.count === 0) fail(back, "This quotation was already processed. Refresh the page.");

  await prisma.quotationMessage.create({
    data: {
      itineraryId: id,
      authorId: user.id,
      authorRole: "CUSTOMER",
      message: "Quotation accepted.",
    },
  });

  revalidatePath(back);
  revalidatePath("/account/quotations");
  revalidatePath("/account");
  redirect(`${back}?accepted=1`);
}

export async function rejectQuotationAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 2000);
  const back = `/account/quotations/${id}`;

  const quotation = await loadOwned(id, user.id);
  if (!quotation) fail("/account/quotations", "Quotation not found");
  if (quotation.customerStatus !== "PENDING") fail(back, "This quotation already has a response.");

  const result = await prisma.itinerary.updateMany({
    where: { id, customerStatus: "PENDING" },
    data: {
      customerStatus: "REJECTED",
      status: "REJECTED",
      customerComment: comment || null,
      respondedAt: new Date(),
    },
  });
  if (result.count === 0) fail(back, "This quotation was already processed.");

  await prisma.quotationMessage.create({
    data: {
      itineraryId: id,
      authorId: user.id,
      authorRole: "CUSTOMER",
      message: comment ? `Quotation rejected: ${comment}` : "Quotation rejected.",
    },
  });

  revalidatePath(back);
  redirect(`${back}?rejected=1`);
}

export async function requestModificationAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const message = String(formData.get("message") ?? "").trim();
  const back = `/account/quotations/${id}`;

  if (message.length < 5) fail(back, "Please describe the changes you need.");

  const quotation = await loadOwned(id, user.id);
  if (!quotation) fail("/account/quotations", "Quotation not found");
  if (quotation.customerStatus !== "PENDING") fail(back, "This quotation already has a response.");

  const result = await prisma.itinerary.updateMany({
    where: { id, customerStatus: "PENDING" },
    data: {
      customerStatus: "MODIFICATION_REQUESTED",
      customerComment: message.slice(0, 2000),
      respondedAt: new Date(),
    },
  });
  if (result.count === 0) fail(back, "This quotation was already processed.");

  await prisma.quotationMessage.create({
    data: {
      itineraryId: id,
      authorId: user.id,
      authorRole: "CUSTOMER",
      message: message.slice(0, 2000),
    },
  });

  revalidatePath(back);
  redirect(`${back}?requested=1`);
}

export async function counterofferAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const amount = Math.round(Number(formData.get("amount")));
  const message = String(formData.get("message") ?? "").trim().slice(0, 2000);
  const back = `/account/quotations/${id}`;

  if (!Number.isFinite(amount) || amount <= 0) fail(back, "Enter a valid counteroffer amount.");

  const quotation = await loadOwned(id, user.id);
  if (!quotation) fail("/account/quotations", "Quotation not found");
  if (quotation.customerStatus !== "PENDING") fail(back, "This quotation already has a response.");

  const result = await prisma.itinerary.updateMany({
    where: { id, customerStatus: "PENDING" },
    data: {
      customerStatus: "COUNTEROFFERED",
      counterofferAmount: amount,
      customerComment: message || null,
      respondedAt: new Date(),
    },
  });
  if (result.count === 0) fail(back, "This quotation was already processed.");

  await prisma.quotationMessage.create({
    data: {
      itineraryId: id,
      authorId: user.id,
      authorRole: "CUSTOMER",
      message: message || `Counteroffer: ${amount}`,
      offeredAmount: amount,
    },
  });

  revalidatePath(back);
  redirect(`${back}?offered=1`);
}
