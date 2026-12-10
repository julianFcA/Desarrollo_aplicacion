import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/current-user";
import {
  getPetImageFileExtension,
  PET_IMAGE_MAX_BYTES,
} from "@/lib/pet-image-validation";

const MAX_MULTIPART_OVERHEAD_BYTES = 64 * 1024;

/**
 * Guardar una imagen local únicamente para desarrollo cuando Cloudinary no está
 * configurado. En otros entornos la ruta no está disponible.
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  const auth = await requireUser();

  if (auth.response) return auth.response;

  const contentLength = request.headers.get("content-length");

  if (
    contentLength &&
    Number.isFinite(Number(contentLength)) &&
    Number(contentLength) >
      PET_IMAGE_MAX_BYTES + MAX_MULTIPART_OVERHEAD_BYTES
  ) {
    return NextResponse.json(
      { error: "La imagen supera el límite de 5 MB." },
      { status: 413 }
    );
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Selecciona una imagen válida." },
      { status: 400 }
    );
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Selecciona una imagen válida." },
      { status: 400 }
    );
  }

  if (file.size === 0) {
    return NextResponse.json(
      { error: "El archivo está vacío. Elige otra imagen." },
      { status: 400 }
    );
  }

  if (file.size > PET_IMAGE_MAX_BYTES) {
    return NextResponse.json(
      { error: "La imagen supera el límite de 5 MB." },
      { status: 413 }
    );
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = getPetImageFileExtension(file.type, bytes);

  if (!extension) {
    return NextResponse.json(
      { error: "Formato no admitido. Usa una imagen JPG, PNG o WebP válida." },
      { status: 400 }
    );
  }

  const fileName = `${randomUUID()}.${extension}`;
  const uploadDirectory = path.join(
    process.cwd(),
    "public",
    "uploads",
    "pets"
  );

  try {
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(path.join(uploadDirectory, fileName), bytes, {
      flag: "wx",
    });
  } catch (error) {
    console.error("POST /api/uploads/local", error);

    return NextResponse.json(
      { error: "No pudimos guardar la imagen. Inténtalo de nuevo." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { url: `/uploads/pets/${fileName}` },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}
