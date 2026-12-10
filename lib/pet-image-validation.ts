export const PET_IMAGE_ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const PET_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PET_IMAGE_MAX_LABEL = "5 MB";
export const CLOUDINARY_NOT_CONFIGURED_CODE = "CLOUDINARY_NOT_CONFIGURED";

export function getPetImageFileExtension(
  mimeType: string,
  bytes: Uint8Array
): string | null {
  if (
    mimeType === "image/jpeg" &&
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "jpg";
  }

  if (
    mimeType === "image/png" &&
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  if (
    mimeType === "image/webp" &&
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return "webp";
  }

  return null;
}

export function validatePetImageFile(
  file: File | null | undefined
): string | null {
  if (!file) return "Selecciona una imagen.";

  if (
    !(PET_IMAGE_ACCEPTED_TYPES as readonly string[]).includes(file.type)
  ) {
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
