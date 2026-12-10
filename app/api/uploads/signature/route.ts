import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/current-user";
import {
  CloudinaryConfigError,
  createPetImageUploadSignature,
} from "@/lib/cloudinary";
import { CLOUDINARY_NOT_CONFIGURED_CODE } from "@/lib/pet-image-validation";

/**
 * `POST /api/uploads/signature`
 *
 * Devuelve los parámetros para que el navegador suba una foto directamente a
 * Cloudinary (upload firmado). La autenticación sigue la arquitectura
 * existente: `requireUser()` valida la cookie HTTP-only y responde 401 si no
 * hay sesión válida.
 *
 * La respuesta contiene solo `cloudName`, `apiKey`, `timestamp`, `signature` y
 * `folder`. El API Secret, `CLOUDINARY_URL` y la configuración completa del SDK
 * permanecen en el servidor.
 *
 * `Cache-Control: no-store` evita que una firma quede almacenada en cachés
 * intermedias.
 */
export async function POST() {
  const auth = await requireUser();

  if (auth.response) return auth.response;

  try {
    return NextResponse.json(createPetImageUploadSignature(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof CloudinaryConfigError) {
      // No se registra el valor de la variable, solo el hecho de que falta.
      console.error("POST /api/uploads/signature: CLOUDINARY_URL no configurada.");

      return NextResponse.json(
        {
          error: "La carga de imágenes no está disponible.",
          code: CLOUDINARY_NOT_CONFIGURED_CODE,
        },
        { status: 503 }
      );
    }

    console.error("POST /api/uploads/signature", error);

    return NextResponse.json(
      { error: "Error inesperado al preparar la carga de la imagen." },
      { status: 500 }
    );
  }
}
