/**
 * Customer-safe quotation snapshots.
 * Only approved, customer-visible information is stored here -
 * never supplier costs or TourSet margins.
 */

export type SnapshotSource = {
  quotationRef: string | null;
  title: string;
  versionName: string;
  validUntil: Date | null;
  paxAdults: number;
  paxChildren: number;
  rooms: number;
  vehicleType: string | null;
  totalPrice: number;
  taxPercent: number;
  taxAmount: number;
  discountAmount: number;
  terms: string | null;
  days: {
    dayNumber: number;
    title: string;
    description: string | null;
    breakfast: boolean;
    lunch: boolean;
    dinner: boolean;
    hotelName: string | null;
    hotelCategory: string | null;
    vehicle: string | null;
    guide: string | null;
    places: string | null;
    overnightStay: string | null;
  }[];
  items: {
    type: string;
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
  }[];
  roomLines?: {
    roomType: string;
    occupancy: string | null;
    rooms: number;
    nights: number;
    mealPlan: string | null;
    mealIncluded: boolean;
  }[];
  infants?: number;
};

export function buildQuotationSnapshot(
  itinerary: SnapshotSource,
  extra: Record<string, unknown> = {},
) {
  return JSON.stringify({
    quotationRef: itinerary.quotationRef,
    title: itinerary.title,
    versionName: itinerary.versionName,
    validUntil: itinerary.validUntil?.toISOString() ?? null,
    pax: {
      adults: itinerary.paxAdults,
      children: itinerary.paxChildren,
      rooms: itinerary.rooms,
    },
    vehicleType: itinerary.vehicleType,
    days: itinerary.days.map((day) => ({
      dayNumber: day.dayNumber,
      title: day.title,
      description: day.description,
      meals: { breakfast: day.breakfast, lunch: day.lunch, dinner: day.dinner },
      hotel: [day.hotelName, day.hotelCategory].filter(Boolean).join(" - ") || null,
      vehicle: day.vehicle,
      guide: day.guide,
      places: day.places,
      overnightStay: day.overnightStay,
    })),
    items: itinerary.items.map((item) => ({
      type: item.type,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      amount: item.amount,
    })),
    pricing: {
      total: itinerary.totalPrice,
      taxPercent: itinerary.taxPercent,
      taxAmount: itinerary.taxAmount,
      discountAmount: itinerary.discountAmount,
    },
    stay: {
      infants: itinerary.infants ?? 0,
      roomLines: (itinerary.roomLines ?? []).map((room) => ({
        roomType: room.roomType,
        occupancy: room.occupancy,
        rooms: room.rooms,
        nights: room.nights,
        mealPlan: room.mealPlan,
        mealIncluded: room.mealIncluded,
      })),
    },
    terms: itinerary.terms,
    ...extra,
  });
}
