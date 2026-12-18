import "server-only";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

const DOCUMENT_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;

/** Stores an uploaded public image (package photos, logo) and returns its URL. */
export async function saveImage(file: File, folder = "uploads") {
  const extension = IMAGE_TYPES[file.type];
  if (!extension) {
    throw new Error("Only JPG, PNG, WebP or SVG images are allowed");
  }
  if (file.size > MAX_IMAGE_BYTES) throw new Error("Image must be 5 MB or smaller");

  const filename = `${folder}/${crypto.randomUUID()}.${extension}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(filename, file, {
      access: "public",
      token: process.env.BLOB_READ_WRITE_TOKEN,
      contentType: file.type,
      addRandomSuffix: false,
    });
    return blob.url;
  }

  const filePath = path.join(process.cwd(), "public", filename);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, Buffer.from(await file.arrayBuffer()));
  return `/${filename}`;
}

/**
 * Reads a confidential document (supplier quotation, confirmation, voucher)
 * into memory for storage in the database. These files are never written to
 * public storage; they are served only through the authenticated admin route.
 */
export async function readDocumentFile(file: File) {
  const extension = DOCUMENT_TYPES[file.type];
  if (!extension) {
    throw new Error("Unsupported file type. Allowed: PDF, JPG, PNG, WebP");
  }
  if (file.size > MAX_DOCUMENT_BYTES) throw new Error("File must be 5 MB or smaller");

  return {
    data: new Uint8Array(await file.arrayBuffer()),
    contentType: file.type,
  };
}
