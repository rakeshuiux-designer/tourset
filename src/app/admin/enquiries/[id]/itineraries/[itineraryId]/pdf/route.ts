import { requireStaff } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { renderItineraryPdf } from "@/lib/pdf/render-itinerary";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; itineraryId: string }> },
) {
  await requireStaff();
  const { id, itineraryId } = await params;

  const itinerary = await prisma.itinerary.findFirst({
    where: { id: itineraryId, enquiryId: id },
    select: { id: true },
  });
  if (!itinerary) return new Response("Itinerary not found", { status: 404 });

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
