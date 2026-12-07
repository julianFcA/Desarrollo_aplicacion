import type { ServiceOfferingDocument } from "@/lib/repositories/service-offerings";
import { toServiceResponse, type ServiceResponse } from "../services/serialization";

/**
 * Proveedor dentro de una oferta del catálogo.
 *
 * Subconjunto de `ProviderResponse` (`app/api/providers/serialization.ts`)
 * con los campos que usa la card y el detalle: sin contacto ni descripción,
 * porque el catálogo no los necesita.
 */
export type ServiceOfferingProviderResponse = {
  id: string;
  name: string;
  businessName?: string;
  address?: string;
  city?: string;
  imageUrl?: string;
  rating?: number;
  reviewCount?: number;
};

/**
 * Representación JSON de una oferta del catálogo.
 *
 * `id` es el `_id` de la relación `providerServices` (nunca un `_id` sin
 * serializar); `service` reutiliza el DTO de `GET /api/services` y `provider`
 * expone solo lo que la UI del catálogo consume.
 */
export type ServiceOfferingResponse = {
  id: string;
  service: ServiceResponse;
  provider: ServiceOfferingProviderResponse;
};

/** Convertir el proveedor almacenado en el DTO público de la oferta. */
export function toServiceOfferingProviderResponse(
  provider: ServiceOfferingDocument["provider"]
): ServiceOfferingProviderResponse {
  const response: ServiceOfferingProviderResponse = {
    id: provider._id.toHexString(),
    name: provider.name,
  };

  if (provider.businessName !== undefined) {
    response.businessName = provider.businessName;
  }

  if (provider.address !== undefined) {
    response.address = provider.address;
  }

  if (provider.city !== undefined) {
    response.city = provider.city;
  }

  if (provider.imageUrl !== undefined) {
    response.imageUrl = provider.imageUrl;
  }

  if (provider.rating !== undefined) {
    response.rating = provider.rating;
  }

  if (provider.reviewCount !== undefined) {
    response.reviewCount = provider.reviewCount;
  }

  return response;
}

/** Convertir la oferta almacenada (relación + servicio + proveedor) en su DTO público. */
export function toServiceOfferingResponse(
  offering: ServiceOfferingDocument
): ServiceOfferingResponse {
  return {
    id: offering.relation._id.toHexString(),
    service: toServiceResponse(offering.service),
    provider: toServiceOfferingProviderResponse(offering.provider),
  };
}
