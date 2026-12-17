import { redirect } from "next/navigation";
import { getCurrentUser, isStaffRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { renderItineraryPdf } from "@/lib/pdf/render-itinerary";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/documents/itinerary/${id}/pdf`)}`);

  const itinerary = await prisma.itinerary.findUnique({
    where: { id },
    select: { id: true, enquiry: { select: { customerId: true } } },
  });
  if (!itinerary) return new Response("Itinerary not found", { status: 404 });

  const isOwner =
    itinerary.enquiry.customerId !== null && itinerary.enquiry.customerId === user.id;
  if (!isStaffRole(user.role) && !isOwner) {
    return new Response("Forbidden", { status: 403 });
  }

  const result = await renderItineraryPdf(itinerary.id);
  if (!result) return new Response("Itinerary not found", { status: 404 });

  return new Response(result.data, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="itinerary-${result.reference}-${result.versionName}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
