import "server-only";

import { prisma } from "@/lib/db";

export const SETTING_DEFAULTS: Record<string, string> = {
  company_name: "TourSet",
  tagline: "Your trusted partner for domestic travel across India",
  phone: "+91 94412 30700",
  email: "rakesh.leadux@gmail.com",
  address: "Dilsukhnagar, Hyderabad, Telangana 500060",
  whatsapp: "",
  instagram: "",
  facebook: "",
  youtube: "",
  gstin: "",
  agent_id: "TS-RN-71",
  agent_regions: "Telangana & Andhra Pradesh",
  branch_head: "Rakesh A",
  company_role: "Authorised Travel Agent",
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
