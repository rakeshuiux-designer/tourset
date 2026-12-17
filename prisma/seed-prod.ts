import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "admin@tourset.in";
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    console.log(`Admin already exists: ${email}`);
  } else {
    const password = process.env.ADMIN_PASSWORD ?? `TS-${randomBytes(9).toString("base64url")}`;
    await prisma.user.create({
      data: {
        email,
        name: "Administrator",
        passwordHash: await bcrypt.hash(password, 12),
        role: "ADMIN",
        active: true,
      },
    });
    console.log(`Admin created: ${email}`);
    console.log(`Admin password: ${password}`);
    console.log("Change this password after your first login at /account/profile");
  }

  const settings: Record<string, string> = {
    company_name: "TourSet",
    tagline: "Handcrafted tours across India",
    phone: "+91 00000 00000",
    email: "hello@example.com",
    address: "Office address, City, State, India",
    invoice_prefix: "INV",
    terms:
      "All bookings are subject to availability. Advance payment confirms the booking. Cancellation policy applies as per the quote sent.",
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }
  console.log("Site settings ready.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
