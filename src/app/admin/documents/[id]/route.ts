import { requireStaff } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await requireStaff();
  const { id } = await params;

  const document = await prisma.supplierDocument.findUnique({
    where: { id },
    select: { fileName: true, content: true, contentType: true },
  });
  if (!document?.content) return new Response("Document not found", { status: 404 });

  return new Response(new Blob([document.content as unknown as BlobPart]), {
    headers: {
      "Content-Type": document.contentType ?? "application/octet-stream",
      "Content-Disposition": `inline; filename="${document.fileName.replace(/["\r\n]/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
