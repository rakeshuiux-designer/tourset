# Tourism platform

A full-stack tour operator platform for an India-focused travel business:

- **Public website** - packages by state, package pages with day-wise templates, enquiry form, contact page, SEO metadata and JSON-LD.
- **Admin dashboard** - package manager, enquiry pipeline, itinerary builder, PDF itineraries, bookings, invoices, payments, vendors, customers, complaints, reviews and site settings.
- **Customer portal** - trips and journey details, invoices and payment history, complaints, reviews and profile.
- **Android app** - Capacitor shell for the customer site, distributed as an APK from the website.

It is a single Next.js application backed by Prisma (SQLite locally, PostgreSQL in production).

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| Database | Prisma ORM - SQLite (dev), PostgreSQL (prod) |
| Auth | Email + password (bcrypt), signed JWT session cookie (`jose`) |
| PDFs | `@react-pdf/renderer` with UPI QR codes (`qrcode`) |
| Files | Local `public/uploads` in dev, Vercel Blob in production |
| Mobile | Capacitor Android shell |

## Local setup

Requirements: Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env        # Windows: copy .env.example .env
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open http://localhost:3000.

### Seeded accounts (development only)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@example.com` | `Admin@12345` |
| Staff | `staff@example.com` | `Staff@12345` |
| Customer | `customer@example.com` | `Customer@12345` |

Change these immediately in any real deployment.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `APP_DATABASE_URL` | yes | PostgreSQL pooled connection string used by the app at runtime |
| `APP_DATABASE_URL_UNPOOLED` | migrations | Direct PostgreSQL connection used by Prisma migrations |
| `AUTH_SECRET` | yes | Signs session cookies. Generate a long random value |
| `NEXT_PUBLIC_SITE_URL` | recommended | Canonical site URL for SEO, sitemap and links |
| `BLOB_READ_WRITE_TOKEN` | production uploads | Vercel Blob storage for images |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | optional | Override seeded admin credentials |
| `MOBILE_APP_URL` | optional | URL the Android app loads |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Start the production build |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Create/apply Prisma migrations |
| `npm run db:seed` | Seed demo data and accounts |
| `npm run db:studio` | Prisma Studio |

## How the business flow works

1. Visitor sends an **enquiry** (or staff create one).
2. Staff open the enquiry and create one or more **itinerary versions** (Budget/Standard/Premium), optionally prefilled from a package template.
3. The itinerary builder sets hotels, meals, vehicle, guide, places and price line items.
4. Staff download the **PDF itinerary** and send it to the customer manually.
5. One version is marked **final** and converted to a **booking**.
6. Staff generate an **invoice** from the booking and record **payments** (UPI/bank/cash).
7. The customer sees the booking, invoices, payments and itinerary in their **account**, and can raise complaints and leave reviews.

Packages are templates only - the public site shows package details and a day-wise template, never a customer-specific itinerary.

## Project structure

```
prisma/            schema, migrations and seed
src/app/(site)/    public website
src/app/(auth)/    login and registration
src/app/admin/     admin dashboard and CRUD flows
src/app/account/   customer portal
src/app/documents/ authenticated PDF downloads
src/components/    shared and admin UI
src/lib/           db, auth, settings, storage, PDF, helpers
android/           Capacitor Android project
mobile/www/        placeholder web assets for the shell
```

## Deployment (GitHub + Vercel + PostgreSQL)

Production: **https://tourset-dun.vercel.app** (project `tourset`, functions in Mumbai `bom1`).

1. Create a PostgreSQL database (Supabase, Neon or similar) and copy its connection string.
2. Set environment variables in Vercel: `APP_DATABASE_URL` (pooled), `APP_DATABASE_URL_UNPOOLED` (direct, used for migrations), `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, and `BLOB_READ_WRITE_TOKEN` if using uploads.
3. Apply migrations against production once:
   ```bash
   npx prisma migrate deploy
   ```
4. Seed the first admin account and settings:
   ```bash
   npx tsx prisma/seed-prod.ts
   ```
5. Deploy. Vercel runs `npm run build` automatically; `postinstall` runs `prisma generate`.

## Android app

The Capacitor project lives in `android/`. The app loads the deployed customer site configured in `capacitor.config.ts`.

Building an APK requires JDK 21 and the Android SDK (compile SDK 37 in `android/variables.gradle`).

```bash
npx cap sync android
cd android
./gradlew assembleDebug        # Windows: .\gradlew.bat assembleDebug
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. Host that file on the website for customers to download and install ("Install unknown apps" must be allowed on the phone).

Update `capacitor.config.ts` (or `MOBILE_APP_URL`) with the final site URL before building.

## Security notes

- Passwords hashed with bcrypt (cost 12); sessions are HttpOnly, SameSite=Lax, Secure in production.
- Role checks run in every server action and protected layout, not just in the proxy.
- Input validation with Zod; Prisma prevents SQL injection; React escapes output.
- Security headers set in `next.config.ts`; login/registration rate limited per instance.
- Invoice and itinerary PDFs require authentication and are checksummed against ownership (customers can only download their own).

For a larger deployment, consider a shared rate-limit store, 2FA for admins, and a strict Content Security Policy.

## SEO

Package pages, the home page and contact/enquiry pages emit canonical URLs, Open Graph tags, `TravelAgency`/`TouristTrip` JSON-LD, a sitemap and robots rules. Package SEO title/description are editable per package in the admin panel.
