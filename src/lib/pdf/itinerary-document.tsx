import type { ReactElement } from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  type DocumentProps,
} from "@react-pdf/renderer";

export type ItineraryPdfDay = {
  dayNumber: number;
  title: string;
  description?: string | null;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  hotelName?: string | null;
  hotelCategory?: string | null;
  vehicle?: string | null;
  guide?: string | null;
  places?: string | null;
  overnightStay?: string | null;
};

export type ItineraryPdfItem = {
  description: string;
  quantity: number;
  unitPrice: number;
};

export type ItineraryPdfProps = {
  company: {
    name: string;
    address: string;
    phone: string;
    email: string;
    gstin?: string;
    bankName?: string;
    bankAccountName?: string;
    bankAccountNumber?: string;
    bankIfsc?: string;
    upiId?: string;
  };
  customer: { name: string; phone: string; email: string };
  rooms?: {
    roomType: string;
    occupancy?: string | null;
    rooms: number;
    nights: number;
    mealPlan?: string | null;
    mealIncluded: boolean;
  }[];
  meta: {
    reference: string;
    quotationRef?: string | null;
    title: string;
    versionName: string;
    destination: string;
    travelDate?: string | null;
    pax: string;
    validUntil?: string | null;
    total: number;
  };
  days: ItineraryPdfDay[];
  items: ItineraryPdfItem[];
  terms?: string | null;
  upiQr?: string | null;
};

const brand = "#0e6f60";
const ink = "#1f2937";
const muted = "#6b7280";

function money(value: number) {
  return `Rs. ${new Intl.NumberFormat("en-IN").format(Math.round(value))}`;
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 34,
    paddingBottom: 44,
    paddingHorizontal: 34,
    fontSize: 9,
    color: ink,
    fontFamily: "Helvetica",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 2,
    borderBottomColor: brand,
    paddingBottom: 10,
  },
  companyName: { fontSize: 17, fontFamily: "Helvetica-Bold", color: brand },
  companyLine: { fontSize: 8, color: muted, marginTop: 2 },
  docTitle: { fontSize: 13, fontFamily: "Helvetica-Bold", color: ink, textAlign: "right" },
  docMeta: { fontSize: 8, color: muted, textAlign: "right", marginTop: 2 },
  section: { marginTop: 14 },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: brand,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  grid: { flexDirection: "row", gap: 16 },
  col: { flex: 1 },
  label: { fontSize: 7, color: muted, textTransform: "uppercase", letterSpacing: 0.4 },
  value: { fontSize: 9, marginTop: 1 },
  dayBlock: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 4,
    padding: 8,
    marginBottom: 7,
  },
  dayHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  dayBadge: {
    backgroundColor: brand,
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    paddingVertical: 2,
    paddingHorizontal: 5,
    borderRadius: 8,
  },
  dayTitle: { fontFamily: "Helvetica-Bold", fontSize: 9.5, flex: 1 },
  dayDesc: { marginTop: 3, color: "#374151", lineHeight: 1.35 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 5 },
  chip: {
    backgroundColor: "#f1f5f9",
    borderRadius: 6,
    paddingVertical: 1.5,
    paddingHorizontal: 4,
    fontSize: 7,
    color: "#475569",
  },
  table: { borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 4, overflow: "hidden" },
  tableHead: { flexDirection: "row", backgroundColor: "#f3f4f6", paddingVertical: 4, paddingHorizontal: 6 },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  cDesc: { flex: 4 },
  cQty: { flex: 1, textAlign: "right" },
  cRate: { flex: 1.6, textAlign: "right" },
  cAmount: { flex: 1.6, textAlign: "right" },
  th: { fontFamily: "Helvetica-Bold", fontSize: 7, color: muted, textTransform: "uppercase" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 6,
    paddingTop: 5,
    borderTopWidth: 1.5,
    borderTopColor: brand,
  },
  totalLabel: { fontFamily: "Helvetica-Bold", marginRight: 8 },
  totalValue: { fontFamily: "Helvetica-Bold", color: brand, fontSize: 11 },
  paymentBox: { marginTop: 10, flexDirection: "row", gap: 12, alignItems: "flex-start" },
  qr: { width: 74, height: 74 },
  terms: { fontSize: 7.5, color: "#4b5563", lineHeight: 1.4 },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 34,
    right: 34,
    borderTopWidth: 0.5,
    borderTopColor: "#d1d5db",
    paddingTop: 4,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7,
    color: muted,
  },
});

const chip = (label: string) => (
  <Text key={label} style={styles.chip}>
    {label}
  </Text>
);

export function ItineraryDocument({
  company,
  customer,
  meta,
  days,
  items,
  terms,
  upiQr,
  rooms,
}: ItineraryPdfProps): ReactElement<DocumentProps> {
  return (
    <Document title={`Itinerary ${meta.reference}`} author={company.name} subject={meta.title}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.companyName}>{company.name}</Text>
            <Text style={styles.companyLine}>{company.address}</Text>
            <Text style={styles.companyLine}>
              {company.phone} · {company.email}
            </Text>
            {company.gstin ? <Text style={styles.companyLine}>GSTIN: {company.gstin}</Text> : null}
          </View>
          <View>
            <Text style={styles.docTitle}>TRAVEL ITINERARY</Text>
            <Text style={styles.docMeta}>Ref: {meta.reference}</Text>
            {meta.quotationRef ? (
              <Text style={styles.docMeta}>Quote: {meta.quotationRef}</Text>
            ) : null}
            <Text style={styles.docMeta}>Prepared: {formatDate(new Date().toISOString())}</Text>
            {meta.validUntil ? (
              <Text style={styles.docMeta}>Valid until: {formatDate(meta.validUntil)}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.grid}>
            <View style={styles.col}>
              <Text style={styles.label}>Prepared for</Text>
              <Text style={[styles.value, { fontFamily: "Helvetica-Bold" }]}>{customer.name}</Text>
              <Text style={styles.value}>{customer.phone}</Text>
              <Text style={styles.value}>{customer.email}</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Trip</Text>
              <Text style={[styles.value, { fontFamily: "Helvetica-Bold" }]}>{meta.title}</Text>
              <Text style={styles.value}>{meta.destination}</Text>
              <Text style={styles.value}>
                {meta.pax} · Travel {formatDate(meta.travelDate)}
              </Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Quote</Text>
              <Text style={styles.value}>Version: {meta.versionName}</Text>
              <Text style={styles.value}>Reference: {meta.reference}</Text>
            </View>
          </View>
        </View>

        {rooms && rooms.length > 0 ? (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>Stay & travellers</Text>
            <Text style={styles.value}>
              {meta.pax} · {rooms.reduce((sum, room) => sum + room.rooms, 0)} room(s)
            </Text>
            {rooms.map((room, index) => (
              <Text key={index} style={styles.dayDesc}>
                {`• ${room.rooms} × ${room.roomType} · ${room.nights} night${room.nights === 1 ? "" : "s"}${
                  room.occupancy ? ` · ${room.occupancy} occupancy` : ""
                }${room.mealPlan ? ` · Meal plan ${room.mealPlan}${room.mealIncluded ? " (included)" : ""}` : ""}`}
              </Text>
            ))}
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Day-wise itinerary</Text>          {days.map((day) => {
            const meals = [
              day.breakfast ? "Breakfast" : null,
              day.lunch ? "Lunch" : null,
              day.dinner ? "Dinner" : null,
            ].filter(Boolean) as string[];

            return (
              <View key={day.dayNumber} style={styles.dayBlock} wrap={false}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayBadge}>DAY {day.dayNumber}</Text>
                  <Text style={styles.dayTitle}>{day.title}</Text>
                </View>
                {day.description ? <Text style={styles.dayDesc}>{day.description}</Text> : null}
                <View style={styles.chipRow}>
                  {meals.length ? chip(`Meals: ${meals.join(", ")}`) : null}
                  {day.hotelName ? chip(`Hotel: ${day.hotelName}`) : null}
                  {day.hotelCategory ? chip(day.hotelCategory) : null}
                  {day.vehicle ? chip(`Vehicle: ${day.vehicle}`) : null}
                  {day.guide ? chip(`Guide: ${day.guide}`) : null}
                  {day.overnightStay ? chip(`Night stay: ${day.overnightStay}`) : null}
                </View>
                {day.places ? <Text style={styles.dayDesc}>Places: {day.places}</Text> : null}
              </View>
            );
          })}
        </View>

        {items.length > 0 ? (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>Price breakdown</Text>
            <View style={styles.table}>
              <View style={styles.tableHead}>
                <Text style={[styles.th, styles.cDesc]}>Particulars</Text>
                <Text style={[styles.th, styles.cQty]}>Qty</Text>
                <Text style={[styles.th, styles.cRate]}>Rate</Text>
                <Text style={[styles.th, styles.cAmount]}>Amount</Text>
              </View>
              {items.map((item, index) => (
                <View key={index} style={styles.tableRow}>
                  <Text style={styles.cDesc}>{item.description}</Text>
                  <Text style={styles.cQty}>{item.quantity}</Text>
                  <Text style={styles.cRate}>{money(item.unitPrice)}</Text>
                  <Text style={styles.cAmount}>{money(item.quantity * item.unitPrice)}</Text>
                </View>
              ))}
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>{money(meta.total)}</Text>
            </View>
          </View>
        ) : null}

        <View style={styles.section} wrap={false}>
          <Text style={styles.sectionTitle}>Payment details</Text>
          <View style={styles.paymentBox}>
            {upiQr ? (
              // eslint-disable-next-line jsx-a11y/alt-text
              <Image src={upiQr} style={styles.qr} />
            ) : null}
            <View style={{ flex: 1 }}>
              {company.bankAccountName ? (
                <Text style={styles.value}>Account name: {company.bankAccountName}</Text>
              ) : null}
              {company.bankName ? <Text style={styles.value}>Bank: {company.bankName}</Text> : null}
              {company.bankAccountNumber ? (
                <Text style={styles.value}>Account no: {company.bankAccountNumber}</Text>
              ) : null}
              {company.bankIfsc ? <Text style={styles.value}>IFSC: {company.bankIfsc}</Text> : null}
              {company.upiId ? <Text style={styles.value}>UPI: {company.upiId}</Text> : null}
              {upiQr ? <Text style={[styles.label, { marginTop: 4 }]}>Scan to pay via UPI</Text> : null}
            </View>
          </View>
        </View>

        {terms ? (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>Terms & conditions</Text>
            <Text style={styles.terms}>{terms}</Text>
          </View>
        ) : null}

        <View style={styles.footer} fixed>
          <Text>
            {company.name} · {company.phone} · {company.email}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  );
}
