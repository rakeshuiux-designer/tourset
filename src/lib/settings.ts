import "server-only";

import { prisma } from "@/lib/db";

export const SETTING_DEFAULTS: Record<string, string> = {
  company_name: "Your Travel Company",
  tagline: "Trusted tour operator in India",
  phone: "+91 00000 00000",
  email: "hello@example.com",
  address: "Office address, City, State, India",
  whatsapp: "",
  instagram: "",
  facebook: "",
  youtube: "",
  gstin: "",
  bank_name: "",
  bank_account_name: "",
  bank_account_number: "",
  bank_ifsc: "",
  upi_id: "",
  invoice_prefix: "INV",
  terms: "All bookings are subject to availability. Advance payment confirms the booking.",
};

export type Settings = Record<string, string>;

export async function getSettings(): Promise<Settings> {
  try {
    const rows = await prisma.siteSetting.findMany();
    const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    return { ...SETTING_DEFAULTS, ...stored };
  } catch {
    return { ...SETTING_DEFAULTS };
  }
}

export async function setSetting(key: string, value: string) {
  return prisma.siteSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}
