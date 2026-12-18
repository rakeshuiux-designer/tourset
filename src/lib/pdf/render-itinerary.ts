import "server-only";

import React from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { ItineraryDocument } from "./itinerary-document";

export async function renderItineraryPdf(itineraryId: string) {
  const [itinerary, settings] = await Promise.all([
    prisma.itinerary.findUnique({
      where: { id: itineraryId },
      include: {
        enquiry: true,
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
      },
    }),
    getSettings(),
  ]);

  if (!itinerary) return null;

  let upiQr: string | null = null;
  if (settings.upi_id) {
    const upiUri = `upi://pay?pa=${encodeURIComponent(settings.upi_id)}&pn=${encodeURIComponent(
      settings.company_name,
    )}${itinerary.totalPrice > 0 ? `&am=${itinerary.totalPrice}` : ""}&cu=INR`;
    upiQr = await QRCode.toDataURL(upiUri, { margin: 1, width: 220 });
  }

  const buffer = await renderToBuffer(
    React.createElement(ItineraryDocument, {
      company: {
        name: settings.company_name,
        address: settings.address,
        phone: settings.phone,
        email: settings.email,
        gstin: settings.gstin,
        bankName: settings.bank_name,
        bankAccountName: settings.bank_account_name,
        bankAccountNumber: settings.bank_account_number,
        bankIfsc: settings.bank_ifsc,
        upiId: settings.upi_id,
      },
      customer: {
        name: itinerary.enquiry.name,
        phone: itinerary.enquiry.phone,
        email: itinerary.enquiry.email,
      },
      meta: {
        reference: itinerary.enquiry.reference,
        quotationRef: itinerary.quotationRef,
        title: itinerary.title,
        versionName: itinerary.versionName,
        destination: itinerary.enquiry.destination,
        travelDate: itinerary.enquiry.travelDate?.toISOString() ?? null,
        pax: `${itinerary.enquiry.adults} adults${
          itinerary.enquiry.children ? `, ${itinerary.enquiry.children} children` : ""
        }`,
        validUntil: itinerary.validUntil?.toISOString() ?? null,
        total: itinerary.totalPrice,
      },
      days: itinerary.days.map((day) => ({
        dayNumber: day.dayNumber,
        title: day.title,
        description: day.description,
        breakfast: day.breakfast,
        lunch: day.lunch,
        dinner: day.dinner,
        hotelName: day.hotelName,
        hotelCategory: day.hotelCategory,
        vehicle: day.vehicle,
        guide: day.guide,
        places: day.places,
        overnightStay: day.overnightStay,
      })),
      items: itinerary.items.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
      terms: itinerary.terms ?? settings.terms,
      upiQr,
      rooms: itinerary.roomLines,
    }) as unknown as React.ReactElement<DocumentProps>,
  );

  return {
    data: new Uint8Array(buffer),
    reference: itinerary.enquiry.reference,
    versionName: itinerary.versionName,
  };
}
