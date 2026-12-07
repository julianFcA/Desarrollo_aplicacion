import type { ServiceRequestDocument } from "@/lib/models";

/**
 * Representación JSON de una solicitud.
 *
 * `ObjectId` se serializa como texto hexadecimal y `Date` como ISO 8601. Se
 * expone `id` (no `_id`) para mantener un contrato de API estable, y los campos
 * opcionales solo se incluyen cuando existen.
 */
export type ServiceRequestResponse = {
  id: string;
  userId: string;
  petId: string;
  serviceId: string;
  providerId: string;
  status: ServiceRequestDocument["status"];
  scheduledAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

/** Convertir el documento almacenado en el DTO público de la API. */
export function toServiceRequestResponse(
  serviceRequest: ServiceRequestDocument
): ServiceRequestResponse {
  const response: ServiceRequestResponse = {
    id: serviceRequest._id.toHexString(),
    userId: serviceRequest.userId.toHexString(),
    petId: serviceRequest.petId.toHexString(),
    serviceId: serviceRequest.serviceId.toHexString(),
    providerId: serviceRequest.providerId.toHexString(),
    status: serviceRequest.status,
    createdAt: serviceRequest.createdAt.toISOString(),
    updatedAt: serviceRequest.updatedAt.toISOString(),
  };

  if (serviceRequest.scheduledAt !== undefined) {
    response.scheduledAt = serviceRequest.scheduledAt.toISOString();
  }

  if (serviceRequest.notes !== undefined) {
    response.notes = serviceRequest.notes;
  }

  return response;
}
