import axios from "axios";
import {
  apiClient,
  getHttpErrorDetails,
} from "@/lib/http-client";
import {
  CLOUDINARY_NOT_CONFIGURED_CODE,
  PET_IMAGE_ACCEPTED_TYPES,
  validatePetImageFile,
} from "@/lib/pet-image-validation";

export {
  PET_IMAGE_ACCEPTED_TYPES,
  PET_IMAGE_MAX_BYTES,
  PET_IMAGE_MAX_LABEL,
  validatePetImageFile,
} from "@/lib/pet-image-validation";

/**
 * Subida de fotos de mascotas desde el navegador.
 *
 * Usa una carga firmada a Cloudinary o, solo en desarrollo sin credenciales,
 * el endpoint local. El archivo no se convierte a Base64 ni se guarda en
 * MongoDB o `localStorage`.
 */

/** Valor del atributo `accept` del `<input type="file">`. */
export const PET_IMAGE_ACCEPT = PET_IMAGE_ACCEPTED_TYPES.join(",");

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

function isCloudinaryNotConfigured(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    value.code === CLOUDINARY_NOT_CONFIGURED_CODE
  );
}

function readLocalUploadUrl(value: unknown): string | null {
  if (
    typeof value !== "object" ||
    value === null ||
    !("url" in value) ||
    typeof value.url !== "string"
  ) {
    return null;
  }

  return /^\/uploads\/pets\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/.test(value.url)
    ? value.url
    : null;
}

/** Mensaje de error devuelto por un endpoint propio (`{ error }`). */
function readApiError(data: unknown, fallback: string): string {
  if (
    typeof data === "object" &&
    data !== null &&
    typeof (data as { error?: unknown }).error === "string"
  ) {
    return (data as { error: string }).error;
  }

  return fallback;
}

/** Pedir la firma de upload al endpoint autenticado existente. */
async function requestSignature(): Promise<UploadSignature | null> {
  let data: unknown;

  try {
    const response = await apiClient.post<unknown>(
      "/api/uploads/signature",
      null,
      { headers: { "Cache-Control": "no-store" } }
    );
    data = response.data;
  } catch (error) {
    const { status, data: errorData } = getHttpErrorDetails(error);

    if (
      process.env.NODE_ENV === "development" &&
      status === 503 &&
      isCloudinaryNotConfigured(errorData)
    ) {
      return null;
    }

    const fallback =
      axios.isAxiosError(error) && error.response
        ? "No pudimos preparar la subida de la imagen. Inténtalo de nuevo."
        : "No pudimos preparar la subida de la imagen. Revisa tu conexión e inténtalo de nuevo.";

    throw new PetImageUploadError(
      readApiError(errorData, fallback)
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

async function uploadPetImageLocally(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);

  let data: unknown;

  try {
    const response = await apiClient.post<unknown>("/api/uploads/local", body);
    data = response.data;
  } catch (error) {
    const { data: errorData } = getHttpErrorDetails(error);

    throw new PetImageUploadError(
      readApiError(
        errorData,
        "No pudimos guardar la imagen localmente. Inténtalo de nuevo."
      )
    );
  }

  const url = readLocalUploadUrl(data);

  if (!url) {
    throw new PetImageUploadError(
      "No pudimos guardar la imagen localmente. Inténtalo de nuevo."
    );
  }

  return url;
}

/**
 * Subir una foto de mascota y devolver su URL.
 *
 * La firma se solicita al endpoint existente y el archivo se envía directo a
 * Cloudinary con los parámetros firmados (`timestamp` y `folder`). En
 * desarrollo, si Cloudinary no está configurado, utiliza el endpoint local.
 */
export async function uploadPetImage(file: File): Promise<string> {
  const validationError = validatePetImageFile(file);

  if (validationError) throw new PetImageUploadError(validationError);

  const uploadSignature = await requestSignature();

  if (!uploadSignature) return uploadPetImageLocally(file);

  const { cloudName, apiKey, timestamp, signature, folder } = uploadSignature;

  const body = new FormData();
  body.append("file", file);
  body.append("api_key", apiKey);
  body.append("timestamp", String(timestamp));
  body.append("signature", signature);
  body.append("folder", folder);

  let data: unknown;

  try {
    const response = await axios.post<unknown>(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      body
    );
    data = response.data;
  } catch (error) {
    throw new PetImageUploadError(
      axios.isAxiosError(error) && error.response
        ? "No pudimos subir la imagen. Inténtalo de nuevo."
        : "No pudimos subir la imagen. Revisa tu conexión e inténtalo de nuevo.",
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
