import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const packages = [
  {
    slug: "kashmir-premium-escape",
    title: "Kashmir Premium Escape",
    state: "Jammu & Kashmir",
    location: "Srinagar, Gulmarg, Pahalgam",
    summary: "Dal Lake stays, meadow drives and a shikara sunrise in the Valley.",
    description:
      "A handcrafted Kashmir circuit covering Srinagar's houseboats and Mughal gardens, the meadows of Gulmarg, the valleys of Pahalgam and a day in Sonmarg. Hotels, meals and a private vehicle are arranged around your budget.",
    highlights:
      "Shikara ride on Dal Lake\nGondola ride in Gulmarg\nBetaab Valley and Aru Valley\nMughal gardens of Srinagar\nSonmarg glacier visit",
    inclusions:
      "Accommodation in selected hotels\nBreakfast and dinner\nPrivate vehicle with driver\nLocal sightseeing as per itinerary\nAirport pickup and drop",
    exclusions:
      "Airfare\nLunch\nGondola and pony rides\nEntry tickets\nPersonal expenses",
    durationDays: 5,
    durationNights: 4,
    basePrice: 24999,
    featured: true,
    days: [
      { title: "Arrival in Srinagar", description: "Airport pickup, Dal Lake shikara ride, evening at leisure." },
      { title: "Gulmarg day trip", description: "Drive to Gulmarg, gondola ride and meadow walk, return to Srinagar." },
      { title: "Pahalgam transfer", description: "En route saffron fields and Awantipora ruins. Betaab and Aru valleys." },
      { title: "Sonmarg excursion", description: "Full-day drive to Sonmarg with stops at riverside viewpoints." },
      { title: "Departure", description: "Breakfast, Mughal gardens and airport drop." },
    ],
  },
  {
    slug: "kerala-backwaters",
    title: "Kerala Backwaters & Hills",
    state: "Kerala",
    location: "Munnar, Alleppey, Kochi",
    summary: "Tea hills, a houseboat night and Kochi's colonial lanes.",
    description:
      "A relaxed Kerala route: misty Munnar tea estates, an overnight houseboat on the Alleppey backwaters, and a heritage walk in Fort Kochi.",
    highlights:
      "Tea garden walk in Munnar\nOvernight houseboat\nAlleppey backwaters\nFort Kochi heritage walk\nKathakali performance",
    inclusions:
      "Hotels and houseboat\nBreakfast and dinner\nPrivate car with driver\nAirport transfers",
    exclusions: "Airfare\nLunch\nEntry fees\nBoat rides not listed",
    durationDays: 5,
    durationNights: 4,
    basePrice: 21999,
    featured: true,
    days: [
      { title: "Arrival in Kochi", description: "Airport pickup and transfer to Munnar via waterfalls." },
      { title: "Munnar sightseeing", description: "Tea museum, Mattupetty dam, echo point and tea estate walk." },
      { title: "Alleppey houseboat", description: "Drive down and board the houseboat for an overnight cruise." },
      { title: "Kochi", description: "Disembark, transfer to Kochi, Fort Kochi walk and Kathakali show." },
      { title: "Departure", description: "Breakfast and airport drop." },
    ],
  },
  {
    slug: "rajasthan-royal-trail",
    title: "Rajasthan Royal Trail",
    state: "Rajasthan",
    location: "Jaipur, Jodhpur, Udaipur",
    summary: "Forts, palaces and lake sunsets across the Pink, Blue and Lake cities.",
    description:
      "The classic Rajasthan triangle with comfortable drives: Jaipur's forts and bazaars, Jodhpur's blue lanes and Mehrangarh, and Udaipur's lakes and palaces.",
    highlights:
      "Amber Fort\nMehrangarh Fort\nCity Palace Udaipur\nLake Pichola boat ride\nLocal bazaars",
    inclusions: "Hotels\nBreakfast and dinner\nPrivate car\nDriver allowance\nToll and parking",
    exclusions: "Airfare/train\nLunch\nMonument tickets\nGuide charges",
    durationDays: 6,
    durationNights: 5,
    basePrice: 27999,
    featured: false,
    days: [
      { title: "Arrival in Jaipur", description: "Pickup and evening at leisure." },
      { title: "Jaipur", description: "Amber Fort, Hawa Mahal, City Palace and bazaars." },
      { title: "Jaipur to Jodhpur", description: "Drive to Jodhpur, evening in the blue city lanes." },
      { title: "Jodhpur to Udaipur", description: "Mehrangarh Fort morning, drive to Udaipur via Ranakpur." },
      { title: "Udaipur", description: "City Palace, Saheliyon ki Bari and Lake Pichola boat ride." },
      { title: "Departure", description: "Breakfast and airport/station drop." },
    ],
  },
  {
    slug: "goa-beach-holiday",
    title: "Goa Beach Holiday",
    state: "Goa",
    location: "North Goa",
    summary: "Beach hopping, sunset cruises and Portuguese heritage.",
    description:
      "A short beach break with a mix of North Goa's lively beaches, a Mandovi river cruise and a day trip to old Goa's churches.",
    highlights: "Baga and Calangute beaches\nMandovi sunset cruise\nOld Goa churches\nAnjuna flea market\nWater sports",
    inclusions: "Beach resort stay\nBreakfast\nAirport transfers\nSightseeing cab",
    exclusions: "Flights\nMeals other than breakfast\nWater sports\nCruise tickets",
    durationDays: 4,
    durationNights: 3,
    basePrice: 14999,
    featured: true,
    days: [
      { title: "Arrival", description: "Airport pickup, beach evening." },
      { title: "North Goa tour", description: "Beaches, forts and sunset cruise." },
      { title: "Old Goa", description: "Churches, Panjim market and free time." },
      { title: "Departure", description: "Breakfast and airport drop." },
    ],
  },
  {
    slug: "himachal-hill-retreat",
    title: "Himachal Hill Retreat",
    state: "Himachal Pradesh",
    location: "Shimla, Manali",
    summary: "Pine forests, mountain roads and snow views in the Himalayas.",
    description:
      "A family-friendly Himachal loop from Shimla's mall road to Manali's valleys and Solang, with comfortable hotels and a private vehicle.",
    highlights: "Kufri\nSolang Valley\nHadimba Temple\nMall Road Shimla\nVashisht hot springs",
    inclusions: "Hotels\nBreakfast and dinner\nPrivate vehicle\nSightseeing",
    exclusions: "Flights/bus\nLunch\nAdventure activities\nEntry tickets",
    durationDays: 5,
    durationNights: 4,
    basePrice: 18999,
    featured: false,
    days: [
      { title: "Arrival in Shimla", description: "Pickup from Chandigarh and transfer to Shimla." },
      { title: "Shimla", description: "Kufri, Jakhoo Temple and Mall Road." },
      { title: "Shimla to Manali", description: "Scenic drive via Kullu Valley." },
      { title: "Manali", description: "Solang Valley, Hadimba Temple and Vashisht." },
      { title: "Departure", description: "Drive to Chandigarh for departure." },
    ],
  },
  {
    slug: "ladakh-adventure",
    title: "Ladakh Adventure",
    state: "Ladakh",
    location: "Leh, Nubra, Pangong",
    summary: "High passes, monasteries and the Pangong blue.",
    description:
      "A high-altitude Ladakh circuit with acclimatisation days in Leh, the sand dunes of Nubra and a Pangong lake stay.",
    highlights: "Pangong Lake\nNubra Valley dunes\nKhardung La\nThiksey Monastery\nMagnetic Hill",
    inclusions: "Hotels and camps\nBreakfast and dinner\nSUV with driver\nInner line permits\nOxygen support",
    exclusions: "Flights\nLunch\nMonastery tickets\nCamel ride",
    durationDays: 6,
    durationNights: 5,
    basePrice: 32999,
    featured: false,
    days: [
      { title: "Arrival in Leh", description: "Rest and acclimatisation, evening market walk." },
      { title: "Leh local", description: "Thiksey, Hemis and Shey monasteries, Magnetic Hill." },
      { title: "Nubra", description: "Drive via Khardung La, evening dunes." },
      { title: "Pangong", description: "Drive via Shyok river to Pangong Lake, camp night." },
      { title: "Back to Leh", description: "Sunrise at the lake and drive via Chang La." },
      { title: "Departure", description: "Airport drop." },
    ],
  },
];

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@example.com";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "Admin@12345";
  const staffPassword = process.env.STAFF_PASSWORD ?? "Staff@12345";
  const customerPassword = process.env.CUSTOMER_PASSWORD ?? "Customer@12345";

  const [adminHash, staffHash, customerHash] = await Promise.all([
    bcrypt.hash(adminPassword, 12),
    bcrypt.hash(staffPassword, 12),
    bcrypt.hash(customerPassword, 12),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash: adminHash, role: "ADMIN", active: true },
    create: { email: adminEmail, passwordHash: adminHash, name: "Admin", role: "ADMIN" },
  });

  await prisma.user.upsert({
    where: { email: "staff@example.com" },
    update: { passwordHash: staffHash, role: "STAFF", active: true },
    create: { email: "staff@example.com", passwordHash: staffHash, name: "Staff Member", role: "STAFF" },
  });

  await prisma.user.upsert({
    where: { email: "customer@example.com" },
    update: { passwordHash: customerHash, role: "CUSTOMER", active: true },
    create: {
      email: "customer@example.com",
      passwordHash: customerHash,
      name: "Demo Customer",
      phone: "+91 98765 43210",
      role: "CUSTOMER",
    },
  });

  const settings: Record<string, string> = {
    company_name: "Your Travel Company",
    tagline: "Handcrafted tours across India",
    phone: "+91 00000 00000",
    email: "hello@example.com",
    address: "Office address, City, State, India",
    upi_id: "yourcompany@upi",
    bank_account_name: "Your Travel Company",
    terms:
      "All bookings are subject to availability. Advance payment confirms the booking. Cancellation policy applies as per the quote sent.",
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }

  for (const pkg of packages) {
    const { days, ...data } = pkg;
    const existing = await prisma.package.findUnique({ where: { slug: pkg.slug } });
    if (existing) continue;

    await prisma.package.create({
      data: {
        ...data,
        published: true,
        features: "Meals,Transfer,Sightseeing,Hotel",
        createdById: admin.id,
        days: {
          create: days.map((day, index) => ({
            dayNumber: index + 1,
            title: day.title,
            description: day.description,
            meals: index === days.length - 1 ? "Breakfast" : "Breakfast, Dinner",
            hotelCategory: "3 Star / 4 Star",
          })),
        },
      },
    });
  }

  console.log("Seed complete.");
  console.log(`Admin:    ${adminEmail} / ${adminPassword}`);
  console.log(`Staff:    staff@example.com / ${staffPassword}`);
  console.log(`Customer: customer@example.com / ${customerPassword}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
