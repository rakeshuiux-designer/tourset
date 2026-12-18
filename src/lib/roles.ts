export const STAFF_ROLES = ["ADMIN", "MANAGER", "SALES", "ACCOUNTS"] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrator",
  MANAGER: "Operations Manager",
  SALES: "Sales Executive",
  ACCOUNTS: "Accounts Executive",
  STAFF: "Staff",
  CUSTOMER: "Customer",
};

export function isStaffRole(role: string) {
  return role !== "CUSTOMER";
}
