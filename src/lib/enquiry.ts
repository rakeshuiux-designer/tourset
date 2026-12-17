export const ENQUIRY_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "NEGOTIATION",
  "WON",
  "LOST",
] as const;

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];
