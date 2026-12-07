import type { ServiceDocument } from "@/lib/models";

/**
 * Representación JSON de un servicio del catálogo.
 *
 * `_id` se serializa como `id` (texto hexadecimal) y los campos opcionales solo
 * se incluyen cuando existen. No se exponen campos internos de persistencia
 * (`active`, `createdAt`, `updatedAt`).
 */
export type ServiceResponse = {
  id: string;
  name: string;
  description: string;
  category: string;
  imageUrl?: string;
  durationMinutes?: number;
  price?: number;
};

/** Convertir el documento almacenado en el DTO público del catálogo. */
export function toServiceResponse(service: ServiceDocument): ServiceResponse {
  const response: ServiceResponse = {
    id: service._id.toHexString(),
    name: service.name,
    description: service.description,
    category: service.category,
  };

  if (service.imageUrl !== undefined) {
    response.imageUrl = service.imageUrl;
  }

  if (service.durationMinutes !== undefined) {
    response.durationMinutes = service.durationMinutes;
  }

  if (service.price !== undefined) {
    response.price = service.price;
  }

  return response;
}
