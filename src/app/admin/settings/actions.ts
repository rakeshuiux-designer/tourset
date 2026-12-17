"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { setSetting } from "@/lib/settings";

const ALLOWED_KEYS = [
  "company_name",
  "tagline",
  "phone",
  "email",
  "address",
  "whatsapp",
  "instagram",
  "facebook",
  "youtube",
  "gstin",
  "agent_id",
  "agent_regions",
  "branch_head",
  "company_role",
  "bank_name",
  "bank_account_name",
  "bank_account_number",
  "bank_ifsc",
  "upi_id",
  "invoice_prefix",
  "terms",
];

export async function saveSettingsAction(formData: FormData) {
  await requireAdmin();

  for (const key of ALLOWED_KEYS) {
    const value = formData.get(key);
    if (typeof value === "string") {
      await setSetting(key, value.trim());
    }
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=1");
}
