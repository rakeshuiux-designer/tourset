# Admin guide

## Signing in

- Admin/staff: `https://tourset-dun.vercel.app/login` → you land on `/admin`.
- Customers use the same login page and land on `/account`.

Change the seeded admin password at `/account/profile` after the first login.

## Daily workflow

### 1. Add packages
`Admin → Packages → New package`

- Title, state, locations, duration, starting price.
- Cover image: paste a URL or upload a file (uploads need `BLOB_READ_WRITE_TOKEN` in production).
- Day-wise template: one block per day with title, description, meals, hotel category, activities.
- Highlights, inclusions, exclusions and SEO title/description.
- Tick **Published** to show it on the website, **Featured** to pin it on the home page.

### 2. Handle enquiries
`Admin → Enquiries`

- New website enquiries appear with status **New**.
- Open an enquiry to see customer details, dates, pax, budget, hotel/meal/vehicle preferences.
- Update the pipeline status (Contacted → Quoted → Negotiation → Won/Lost).

### 3. Build an itinerary
Inside an enquiry → **New itinerary** (choose Budget/Standard/Premium).

- The package template is copied in when the enquiry came from a package.
- Edit each day: title, description, meals, hotel name/category, vehicle, guide, places, overnight stay.
- Add price rows (hotel, transport, meals, guide, tickets…). The total is calculated automatically.
- **Save itinerary**, then **Download PDF** - the PDF uses your branding, bank details and UPI QR from Settings.
- Send the PDF to the customer manually (email/WhatsApp).
- If several versions exist, mark the accepted one **Final**.

### 4. Convert to a booking
On the itinerary page → **Convert to booking** (travel date, total, advance).

- This marks the enquiry **Won** and the itinerary **Accepted**.
- The customer now sees the trip in their account.

### 5. Invoice and payments
On the booking page:

- **Create invoice** (GST %, due date) → open the invoice → **Download PDF**.
- **Record payment** for UPI/bank/cash/cheque. Invoice status becomes Partial/Paid automatically and the booking balance updates.

### 6. Customers, vendors, complaints, reviews
- `Customers`: every registered customer with their enquiries, bookings and invoices.
- `Vendors`: hotel, vehicle and guide partners with contact details and negotiated-rate notes.
- `Complaints`: reply with resolution notes and change status/priority; customers see it in their account.
- `Reviews`: approve or reject customer reviews; approved ones appear on package pages.

### 7. Settings
`Admin → Settings` (admin only): company name, tagline, phone, email, office address, WhatsApp, social links, GSTIN, bank details, UPI ID, invoice prefix and default terms. Everything here feeds the website and PDFs.

## Notes

- The website never shows customer itineraries - only package pages and your enquiry form.
- Customers can download their own invoice and final itinerary PDFs from their account.
- Staff accounts can do everything except delete packages/vendors and edit settings.
