import "server-only";

import { v2 as cloudinary } from "cloudinary";

/**
 * Capa server-only de Cloudinary.
 *
 * La configuración se toma de `CLOUDINARY_URL`
 * (`cloudinary://API_KEY:API_SECRET@CLOUD_NAME`), una variable de servidor: el
 * API Secret nunca se expone al navegador ni se registra en logs. Este módulo
 * no conoce MongoDB ni la lógica de mascotas; solo centraliza la configuración
 * del SDK y la firma de uploads.
 */

/** Carpeta lógica de Cloudinary donde vivirán las fotos de mascotas. */
export const PET_IMAGES_FOLDER = "petcare/pets";

/**
 * Datos que el navegador necesita para subir una imagen firmada directamente a
 * Cloudinary. No incluye el API Secret: la firma la calcula este módulo en el
 * servidor y el secreto nunca sale de aquí.
 */
export type PetImageUploadSignature = {
  cloudName: string;
  /**
   * `api_key` de Cloudinary. Es un identificador público que la API de upload
   * exige junto con la firma; no permite firmar ni administrar la cuenta.
   */
  apiKey: string;
  /** Marca de tiempo (segundos Unix) incluida en la firma. */
  timestamp: number;
  /** Firma `SHA-1`/`SHA-256` calculada con el API Secret. */
  signature: string;
  /** Carpeta de destino del upload (`petcare/pets`). */
  folder: string;
};

/** `CLOUDINARY_URL` falta o no tiene el formato esperado. */
export class CloudinaryConfigError extends Error {
  constructor(message = "CLOUDINARY_URL no está definida o no es válida.") {
    super(message);
    this.name = "CloudinaryConfigError";
  }
}

type CloudinaryCredentials = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

/** Credenciales ya validadas: se configuran una sola vez por proceso. */
let credentials: CloudinaryCredentials | null = null;

/**
 * Descomponer `cloudinary://API_KEY:API_SECRET@CLOUD_NAME` sin registrar nunca
 * el valor de la variable.
 */
function parseCloudinaryUrl(rawUrl: string): CloudinaryCredentials {
  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    throw new CloudinaryConfigError();
  }

  const cloudName = url.hostname;
  const apiKey = decodeURIComponent(url.username);
  const apiSecret = decodeURIComponent(url.password);

  if (!cloudName || !apiKey || !apiSecret) {
    throw new CloudinaryConfigError();
  }

  return { cloudName, apiKey, apiSecret };
}

/**
 * Configurar el SDK de Cloudinary a partir de `CLOUDINARY_URL`.
 *
 * Se ejecuta de forma perezosa (en la primera petición que lo necesita) para
 * que el build y las rutas que no suben imágenes funcionen sin la variable.
 */
function getCredentials(): CloudinaryCredentials {
  if (credentials) return credentials;

  const rawUrl = process.env.CLOUDINARY_URL;

  if (!rawUrl) throw new CloudinaryConfigError();

  const parsed = parseCloudinaryUrl(rawUrl);

  cloudinary.config({
    cloud_name: parsed.cloudName,
    api_key: parsed.apiKey,
    api_secret: parsed.apiSecret,
    secure: true,
  });

  credentials = parsed;

  return credentials;
}

/**
 * Generar los parámetros de un upload firmado de foto de mascota.
 *
 * Solo se firman `timestamp` y `folder`; el `public_id` definitivo se decidirá
 * cuando se implemente la subida real. El navegador recibe `cloudName`,
 * `apiKey`, `timestamp`, `signature` y `folder`: nunca el API Secret.
 *
 * Se llama únicamente desde Route Handlers autenticados.
 */
export function createPetImageUploadSignature(): PetImageUploadSignature {
  const { cloudName, apiKey, apiSecret } = getCredentials();
  const timestamp = Math.floor(Date.now() / 1000);

  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder: PET_IMAGES_FOLDER },
    apiSecret
  );

  return { cloudName, apiKey, timestamp, signature, folder: PET_IMAGES_FOLDER };
}
