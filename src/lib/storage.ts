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

async function saveFile(
  file: File,
  folder: string,
  allowed: Record<string, string>,
  maxBytes: number,
) {
  const extension = allowed[file.type];
  if (!extension) {
    throw new Error("Unsupported file type. Allowed: " + Object.keys(allowed).join(", "));
  }
  if (file.size > maxBytes) {
    throw new Error(`File must be ${Math.round(maxBytes / (1024 * 1024))} MB or smaller`);
  }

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

/** Stores an uploaded image and returns its public URL. */
export async function saveImage(file: File, folder = "uploads") {
  return saveFile(file, folder, IMAGE_TYPES, 5 * 1024 * 1024);
}

/** Stores an uploaded document (PDF or image) and returns its public URL. */
export async function saveDocument(file: File, folder = "documents") {
  return saveFile(file, folder, DOCUMENT_TYPES, 5 * 1024 * 1024);
}
