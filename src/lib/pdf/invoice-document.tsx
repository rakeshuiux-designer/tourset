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

export type InvoicePdfProps = {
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
  customer: { name: string; email?: string | null; phone?: string | null };
  meta: {
    number: string;
    status: string;
    issueDate: string;
    dueDate?: string | null;
    bookingReference?: string | null;
    enquiryReference?: string | null;
  };
  items: { description: string; quantity: number; rate: number; amount: number }[];
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
  paid: number;
  notes?: string | null;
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
  page: { padding: 36, fontSize: 9, color: ink, fontFamily: "Helvetica" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 2,
    borderBottomColor: brand,
    paddingBottom: 10,
  },
  companyName: { fontSize: 17, fontFamily: "Helvetica-Bold", color: brand },
  companyLine: { fontSize: 8, color: muted, marginTop: 2 },
  docTitle: { fontSize: 16, fontFamily: "Helvetica-Bold", color: ink, textAlign: "right" },
  docMeta: { fontSize: 8, color: muted, textAlign: "right", marginTop: 2 },
  section: { marginTop: 16 },
  grid: { flexDirection: "row", gap: 18 },
  col: { flex: 1 },
  label: { fontSize: 7, color: muted, textTransform: "uppercase", letterSpacing: 0.4 },
  value: { fontSize: 9.5, marginTop: 2 },
  table: { marginTop: 6, borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 4, overflow: "hidden" },
  tableHead: { flexDirection: "row", backgroundColor: brand, paddingVertical: 5, paddingHorizontal: 7 },
  tableRow: { flexDirection: "row", paddingVertical: 5, paddingHorizontal: 7, borderTopWidth: 1, borderTopColor: "#f1f5f9" },
  th: { color: "#ffffff", fontFamily: "Helvetica-Bold", fontSize: 7, textTransform: "uppercase" },
  cDesc: { flex: 5 },
  cQty: { flex: 1, textAlign: "right" },
  cRate: { flex: 1.6, textAlign: "right" },
  cAmount: { flex: 1.6, textAlign: "right" },
  totals: { marginTop: 8, flexDirection: "row", justifyContent: "flex-end" },
  totalsBox: { width: 220 },
  totalLine: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  grand: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1.5,
    borderTopColor: brand,
    marginTop: 4,
    paddingTop: 5,
  },
  grandLabel: { fontFamily: "Helvetica-Bold", fontSize: 10 },
  grandValue: { fontFamily: "Helvetica-Bold", fontSize: 11, color: brand },
  paymentBox: { flexDirection: "row", gap: 14, marginTop: 8, alignItems: "flex-start" },
  qr: { width: 78, height: 78 },
  terms: { fontSize: 7.5, color: "#4b5563", lineHeight: 1.4 },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 36,
    right: 36,
    borderTopWidth: 0.5,
    borderTopColor: "#d1d5db",
    paddingTop: 4,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7,
    color: muted,
  },
});

export function InvoiceDocument({
  company,
  customer,
  meta,
  items,
  subtotal,
  taxPercent,
  taxAmount,
  total,
  paid,
  notes,
  terms,
  upiQr,
}: InvoicePdfProps): ReactElement<DocumentProps> {
  const balance = Math.max(0, total - paid);

  return (
    <Document title={`Invoice ${meta.number}`} author={company.name}>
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
            <Text style={styles.docTitle}>INVOICE</Text>
            <Text style={styles.docMeta}>{meta.number}</Text>
            <Text style={styles.docMeta}>Issued: {formatDate(meta.issueDate)}</Text>
            {meta.dueDate ? <Text style={styles.docMeta}>Due: {formatDate(meta.dueDate)}</Text> : null}
            <Text style={styles.docMeta}>Status: {meta.status}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.grid}>
            <View style={styles.col}>
              <Text style={styles.label}>Bill to</Text>
              <Text style={[styles.value, { fontFamily: "Helvetica-Bold" }]}>{customer.name}</Text>
              {customer.phone ? <Text style={styles.value}>{customer.phone}</Text> : null}
              {customer.email ? <Text style={styles.value}>{customer.email}</Text> : null}
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>References</Text>
              {meta.bookingReference ? (
                <Text style={styles.value}>Booking: {meta.bookingReference}</Text>
              ) : null}
              {meta.enquiryReference ? (
                <Text style={styles.value}>Enquiry: {meta.enquiryReference}</Text>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.table}>
            <View style={styles.tableHead}>
              <Text style={[styles.th, styles.cDesc]}>Description</Text>
              <Text style={[styles.th, styles.cQty]}>Qty</Text>
              <Text style={[styles.th, styles.cRate]}>Rate</Text>
              <Text style={[styles.th, styles.cAmount]}>Amount</Text>
            </View>
            {items.map((item, index) => (
              <View key={index} style={styles.tableRow}>
                <Text style={styles.cDesc}>{item.description}</Text>
                <Text style={styles.cQty}>{item.quantity}</Text>
                <Text style={styles.cRate}>{money(item.rate)}</Text>
                <Text style={styles.cAmount}>{money(item.amount)}</Text>
              </View>
            ))}
          </View>

          <View style={styles.totals}>
            <View style={styles.totalsBox}>
              <View style={styles.totalLine}>
                <Text>Subtotal</Text>
                <Text>{money(subtotal)}</Text>
              </View>
              {taxPercent > 0 ? (
                <View style={styles.totalLine}>
                  <Text>GST ({taxPercent}%)</Text>
                  <Text>{money(taxAmount)}</Text>
                </View>
              ) : null}
              <View style={styles.grand}>
                <Text style={styles.grandLabel}>Total</Text>
                <Text style={styles.grandValue}>{money(total)}</Text>
              </View>
              <View style={styles.totalLine}>
                <Text>Received</Text>
                <Text>{money(paid)}</Text>
              </View>
              <View style={styles.totalLine}>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>Balance due</Text>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>{money(balance)}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section} wrap={false}>
          <Text style={styles.label}>Payment details</Text>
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
              {upiQr ? <Text style={[styles.label, { marginTop: 5 }]}>Scan to pay via UPI</Text> : null}
            </View>
          </View>
        </View>

        {notes ? (
          <View style={styles.section} wrap={false}>
            <Text style={styles.label}>Notes</Text>
            <Text style={styles.terms}>{notes}</Text>
          </View>
        ) : null}

        {terms ? (
          <View style={styles.section} wrap={false}>
            <Text style={styles.label}>Terms & conditions</Text>
            <Text style={styles.terms}>{terms}</Text>
          </View>
        ) : null}

        <View style={styles.footer} fixed>
          <Text>
            {company.name} · {company.phone} · {company.email}
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
