/**
 * Subida de fotos de mascotas a Cloudinary desde el navegador.
 *
 * El flujo es: `POST /api/uploads/signature` (firma en servidor) → upload
 * firmado directo a Cloudinary → `secure_url`. El archivo no pasa por la API
 * de mascotas ni por MongoDB, no se convierte a Base64 y no se guarda en
 * `localStorage`. El API Secret nunca llega al cliente: aquí solo se usan los
 * datos públicos de la firma.
 */

/** Formatos aceptados por el selector (los que documenta la integración). */
export const PET_IMAGE_ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

/** Valor del atributo `accept` del `<input type="file">`. */
export const PET_IMAGE_ACCEPT = PET_IMAGE_ACCEPTED_TYPES.join(",");

/** Tamaño máximo por archivo: 5 MB (límite de cliente, no del servidor). */
export const PET_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/** Texto del límite para la interfaz. */
export const PET_IMAGE_MAX_LABEL = "5 MB";

/** Respuesta de `POST /api/uploads/signature`. */
interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
}

/** Error de validación o de subida de la imagen, con mensaje para la UI. */
export class PetImageUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PetImageUploadError";
  }
}

function isAcceptedType(file: File): boolean {
  return (PET_IMAGE_ACCEPTED_TYPES as readonly string[]).includes(file.type);
}

/**
 * Validar el archivo antes de subirlo.
 * Devuelve el mensaje de error o `null` si el archivo es válido.
 *
 * Reglas: debe existir, ser JPG/PNG/WebP (por `type` del navegador) y no pasar
 * de `PET_IMAGE_MAX_BYTES`. No se aceptan archivos arbitrarios ni SVG/GIF.
 */
export function validatePetImageFile(file: File | null | undefined): string | null {
  if (!file) return "Selecciona una imagen.";

  if (!isAcceptedType(file)) {
    return "Formato no admitido. Usa una imagen JPG, PNG o WebP.";
  }

  if (file.size === 0) {
    return "El archivo está vacío. Elige otra imagen.";
  }

  if (file.size > PET_IMAGE_MAX_BYTES) {
    return `La imagen supera el límite de ${PET_IMAGE_MAX_LABEL}.`;
  }

  return null;
}

function readSignature(value: unknown): UploadSignature | null {
  if (typeof value !== "object" || value === null) return null;

  const data = value as Record<string, unknown>;

  if (
    typeof data.cloudName !== "string" ||
    typeof data.apiKey !== "string" ||
    typeof data.signature !== "string" ||
    typeof data.folder !== "string" ||
    typeof data.timestamp !== "number"
  ) {
    return null;
  }

  return {
    cloudName: data.cloudName,
    apiKey: data.apiKey,
    timestamp: data.timestamp,
    signature: data.signature,
    folder: data.folder,
  };
}

/** Mensaje de error devuelto por un endpoint propio (`{ error }`). */
async function readApiError(response: Response, fallback: string): Promise<string> {
  try {
    const data: unknown = await response.json();

    if (
      typeof data === "object" &&
      data !== null &&
      typeof (data as { error?: unknown }).error === "string"
    ) {
      return (data as { error: string }).error;
    }
  } catch {
    /* La respuesta no era JSON: se usa el mensaje por defecto. */
  }

  return fallback;
}

/** Pedir la firma de upload al endpoint autenticado existente. */
async function requestSignature(): Promise<UploadSignature> {
  let response: Response;

  try {
    response = await fetch("/api/uploads/signature", {
      method: "POST",
      cache: "no-store",
    });
  } catch {
    throw new PetImageUploadError(
      "No pudimos preparar la subida de la imagen. Revisa tu conexión e inténtalo de nuevo.",
    );
  }

  if (!response.ok) {
    throw new PetImageUploadError(
      await readApiError(
        response,
        "No pudimos preparar la subida de la imagen. Inténtalo de nuevo.",
      ),
    );
  }

  let data: unknown;

  try {
    data = await response.json();
  } catch {
    throw new PetImageUploadError(
      "No pudimos preparar la subida de la imagen. Inténtalo de nuevo.",
    );
  }

  const signature = readSignature(data);

  if (!signature) {
    throw new PetImageUploadError(
      "No pudimos preparar la subida de la imagen. Inténtalo de nuevo.",
    );
  }

  return signature;
}

/**
 * Subir una foto de mascota a Cloudinary y devolver su `secure_url`.
 *
 * La firma se solicita al endpoint existente y el archivo se envía directo a
 * Cloudinary con los parámetros firmados (`timestamp` y `folder`). Si algo
 * falla se lanza `PetImageUploadError` con un mensaje listo para mostrar.
 */
export async function uploadPetImage(file: File): Promise<string> {
  const validationError = validatePetImageFile(file);

  if (validationError) throw new PetImageUploadError(validationError);

  const { cloudName, apiKey, timestamp, signature, folder } =
    await requestSignature();

  const body = new FormData();
  body.append("file", file);
  body.append("api_key", apiKey);
  body.append("timestamp", String(timestamp));
  body.append("signature", signature);
  body.append("folder", folder);

  let response: Response;

  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      { method: "POST", body },
    );
  } catch {
    throw new PetImageUploadError(
      "No pudimos subir la imagen. Revisa tu conexión e inténtalo de nuevo.",
    );
  }

  if (!response.ok) {
    throw new PetImageUploadError(
      "No pudimos subir la imagen. Inténtalo de nuevo.",
    );
  }

  let data: unknown;

  try {
    data = await response.json();
  } catch {
    throw new PetImageUploadError(
      "No pudimos subir la imagen. Inténtalo de nuevo.",
    );
  }

  const secureUrl =
    typeof data === "object" &&
    data !== null &&
    typeof (data as { secure_url?: unknown }).secure_url === "string"
      ? (data as { secure_url: string }).secure_url
      : null;

  if (!secureUrl || !secureUrl.startsWith("https://")) {
    throw new PetImageUploadError(
      "No pudimos subir la imagen. Inténtalo de nuevo.",
    );
  }

  return secureUrl;
}
