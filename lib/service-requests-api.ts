/**
 * Cliente de las APIs de catálogo y solicitudes que consumen
 * `/services`, `/services/request`, `/requests` y `/requests/[id]`.
 *
 * El navegador solo envía referencias (`petId`, `serviceId`, `providerId`) y
 * los datos propios de la solicitud; la sesión HTTP-only identifica al usuario
 * y el servidor administra `userId`, `status`, `_id` y las fechas. Todas las
 * respuestas se normalizan a DTOs con `id`, nunca con `_id`.
 */

import {
  apiClient,
  getHttpErrorDetails,
  isHttpRequestCancelled,
} from "@/lib/http-client";

export interface ServiceCatalogItem {
  id: string;
  name: string;
  description: string;
  category: string;
  imageUrl?: string;
  durationMinutes?: number;
  price?: number;
}

export interface ProviderCatalogItem {
  id: string;
  name: string;
  businessName?: string;
  description: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  imageUrl?: string;
  rating?: number;
  reviewCount?: number;
}

export type ServiceRequestStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled";

/** Proveedor dentro de una oferta del catálogo (`GET /api/service-offerings`). */
export interface ServiceOfferingProvider {
  id: string;
  name: string;
  businessName?: string;
  address?: string;
  city?: string;
  imageUrl?: string;
  rating?: number;
  reviewCount?: number;
}

/**
 * Oferta del catálogo: una relación activa `ProviderService` enriquecida con
 * su servicio y su proveedor.
 *
 * `id` es el `_id` de la relación (`providerServices`), no el del servicio: el
 * catálogo de `/services` lista ofertas, no servicios sueltos. La UI
 * transporta el par `service.id + provider.id` en la navegación.
 */
export interface ServiceOffering {
  id: string;
  service: ServiceCatalogItem;
  provider: ServiceOfferingProvider;
}

export interface ServiceRequestDto {
  id: string;
  userId: string;
  petId: string;
  serviceId: string;
  providerId: string;
  status: ServiceRequestStatus;
  scheduledAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateServiceRequestInput {
  petId: string;
  serviceId: string;
  providerId: string;
  scheduledAt?: string;
  notes?: string;
}

/** Error con el `status` HTTP para que la vista distinga los casos de la API. */
export class ServiceRequestsApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ServiceRequestsApiError";
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

function optionalNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function errorMessageForStatus(
  status: number,
  serverMessage: string | null
): string {
  if (status === 401) {
    return "Tu sesión expiró. Inicia sesión de nuevo para solicitar un servicio.";
  }

  if (status === 400) {
    return serverMessage ?? "Los datos de la solicitud no son válidos.";
  }

  if (status === 404) {
    return (
      serverMessage ??
      "La mascota, el servicio o el proveedor ya no está disponible."
    );
  }

  if (status === 409) {
    return (
      serverMessage ?? "El proveedor ya no ofrece el servicio seleccionado."
    );
  }

  if (status >= 500) {
    return "El servicio no está disponible en este momento. Inténtalo de nuevo.";
  }

  return serverMessage ?? "No pudimos completar la operación. Inténtalo de nuevo.";
}

function parseError(error: unknown): ServiceRequestsApiError {
  if (isHttpRequestCancelled(error)) throw error;

  const { status, data } = getHttpErrorDetails(error);
  const serverMessage =
    isRecord(data) && typeof data.error === "string" ? data.error : null;

  return new ServiceRequestsApiError(
    errorMessageForStatus(status, serverMessage),
    status
  );
}

async function requestJson(
  path: string,
  init?: {
    method?: "GET" | "POST" | "PATCH";
    data?: unknown;
    signal?: AbortSignal;
  }
): Promise<unknown> {
  try {
    const response = await apiClient.request<unknown>({
      url: path,
      method: init?.method ?? "GET",
      data: init?.data,
      signal: init?.signal,
      headers: { "Cache-Control": "no-store" },
    });

    return response.data ?? null;
  } catch (error) {
    if (isHttpRequestCancelled(error)) throw error;

    const apiError = parseError(error);

    if (apiError.status === 0) {
      throw new ServiceRequestsApiError(
        "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
        0
      );
    }

    throw apiError;
  }
}

function toService(value: unknown): ServiceCatalogItem | null {
  if (!isRecord(value)) return null;

  if (
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.description !== "string" ||
    typeof value.category !== "string"
  ) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    description: value.description,
    category: value.category,
    imageUrl: optionalString(value.imageUrl),
    durationMinutes: optionalNumber(value.durationMinutes),
    price: optionalNumber(value.price),
  };
}

function toProvider(value: unknown): ProviderCatalogItem | null {
  if (!isRecord(value)) return null;

  if (
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.description !== "string"
  ) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    businessName: optionalString(value.businessName),
    description: value.description,
    phone: optionalString(value.phone),
    email: optionalString(value.email),
    address: optionalString(value.address),
    city: optionalString(value.city),
    imageUrl: optionalString(value.imageUrl),
    rating: optionalNumber(value.rating),
    reviewCount: optionalNumber(value.reviewCount),
  };
}

const SERVICE_REQUEST_STATUSES: readonly ServiceRequestStatus[] = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
];

function toServiceRequest(value: unknown): ServiceRequestDto | null {
  if (!isRecord(value)) return null;

  /* El POST existente devuelve el documento con `_id`; el DTO del cliente
     expone siempre `id` y nunca `_id`. */
  const id =
    typeof value.id === "string"
      ? value.id
      : typeof value._id === "string"
        ? value._id
        : null;

  if (
    !id ||
    typeof value.userId !== "string" ||
    typeof value.petId !== "string" ||
    typeof value.serviceId !== "string" ||
    typeof value.providerId !== "string" ||
    typeof value.createdAt !== "string" ||
    typeof value.updatedAt !== "string" ||
    typeof value.status !== "string" ||
    !SERVICE_REQUEST_STATUSES.includes(value.status as ServiceRequestStatus)
  ) {
    return null;
  }

  return {
    id,
    userId: value.userId,
    petId: value.petId,
    serviceId: value.serviceId,
    providerId: value.providerId,
    status: value.status as ServiceRequestStatus,
    scheduledAt: optionalString(value.scheduledAt),
    notes: optionalString(value.notes),
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

/** `GET /api/services` — catálogo activo de servicios. */
export async function fetchServices(
  signal?: AbortSignal
): Promise<ServiceCatalogItem[]> {
  const data = await requestJson("/api/services", { method: "GET", signal });

  if (!isRecord(data) || !Array.isArray(data.services)) {
    throw new ServiceRequestsApiError("Respuesta inesperada del servidor.", 500);
  }

  return data.services
    .map(toService)
    .filter((service): service is ServiceCatalogItem => service !== null);
}

/** `GET /api/providers?serviceId=...` — proveedores activos del servicio. */
export async function fetchProviders(
  serviceId: string,
  signal?: AbortSignal
): Promise<ProviderCatalogItem[]> {
  const data = await requestJson(
    `/api/providers?serviceId=${encodeURIComponent(serviceId)}`,
    { method: "GET", signal }
  );

  if (!isRecord(data) || !Array.isArray(data.providers)) {
    throw new ServiceRequestsApiError("Respuesta inesperada del servidor.", 500);
  }

  return data.providers
    .map(toProvider)
    .filter((provider): provider is ProviderCatalogItem => provider !== null);
}

function toServiceOfferingProvider(
  value: unknown
): ServiceOfferingProvider | null {
  if (!isRecord(value)) return null;

  if (typeof value.id !== "string" || typeof value.name !== "string") {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    businessName: optionalString(value.businessName),
    address: optionalString(value.address),
    city: optionalString(value.city),
    imageUrl: optionalString(value.imageUrl),
    rating: optionalNumber(value.rating),
    reviewCount: optionalNumber(value.reviewCount),
  };
}

function toServiceOffering(value: unknown): ServiceOffering | null {
  if (!isRecord(value)) return null;

  if (typeof value.id !== "string") return null;

  const service = toService(value.service);
  const provider = toServiceOfferingProvider(value.provider);

  if (!service || !provider) return null;

  return { id: value.id, service, provider };
}

/** `GET /api/service-offerings` — ofertas activas del catálogo de `/services`. */
export async function fetchServiceOfferings(
  signal?: AbortSignal
): Promise<ServiceOffering[]> {
  const data = await requestJson("/api/service-offerings", {
    method: "GET",
    signal,
  });

  if (!isRecord(data) || !Array.isArray(data.offerings)) {
    throw new ServiceRequestsApiError("Respuesta inesperada del servidor.", 500);
  }

  return data.offerings
    .map(toServiceOffering)
    .filter((offering): offering is ServiceOffering => offering !== null);
}

/** `GET /api/service-requests` — solicitudes del usuario autenticado. */
export async function fetchServiceRequests(
  signal?: AbortSignal
): Promise<ServiceRequestDto[]> {
  const data = await requestJson("/api/service-requests", {
    method: "GET",
    signal,
  });

  if (!Array.isArray(data)) {
    throw new ServiceRequestsApiError("Respuesta inesperada del servidor.", 500);
  }

  return data
    .map(toServiceRequest)
    .filter(
      (serviceRequest): serviceRequest is ServiceRequestDto =>
        serviceRequest !== null
    );
}

/** `GET /api/service-requests/[id]` — una solicitud del usuario autenticado. */
export async function fetchServiceRequestById(
  id: string,
  signal?: AbortSignal
): Promise<ServiceRequestDto> {
  const data = await requestJson(
    `/api/service-requests/${encodeURIComponent(id)}`,
    { method: "GET", signal }
  );

  const serviceRequest = toServiceRequest(data);

  if (!serviceRequest) {
    throw new ServiceRequestsApiError("Respuesta inesperada del servidor.", 500);
  }

  return serviceRequest;
}

/** `POST /api/service-requests` — crear una solicitud real. */
export async function createServiceRequest(
  input: CreateServiceRequestInput
): Promise<ServiceRequestDto> {
  const data = await requestJson("/api/service-requests", {
    method: "POST",
    data: input,
  });

  const serviceRequest = toServiceRequest(data);

  if (!serviceRequest) {
    throw new ServiceRequestsApiError("Respuesta inesperada del servidor.", 500);
  }

  return serviceRequest;
}

/**
 * Campos que acepta `PATCH /api/service-requests/[id]` (contrato del backend):
 * únicamente `status`, `scheduledAt` y `notes`. `null` en un campo opcional
 * significa eliminarlo del documento. El resto (`id`, `userId`, `petId`,
 * `serviceId`, `providerId`, `createdAt`, `updatedAt`) es inmutable y el
 * servidor lo rechaza; el propietario sale de la sesión HTTP-only.
 */
export interface UpdateServiceRequestInput {
  status?: ServiceRequestStatus;
  /** ISO 8601 (texto) o `null` para eliminar la fecha programada. */
  scheduledAt?: string | null;
  /** Texto ya recortado o `null` para eliminar las notas. */
  notes?: string | null;
}

/** `PATCH /api/service-requests/[id]` — actualizar una solicitud real. */
export async function updateServiceRequest(
  id: string,
  updates: UpdateServiceRequestInput
): Promise<ServiceRequestDto> {
  const data = await requestJson(
    `/api/service-requests/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      data: updates,
    }
  );

  const serviceRequest = toServiceRequest(data);

  if (!serviceRequest) {
    throw new ServiceRequestsApiError("Respuesta inesperada del servidor.", 500);
  }

  return serviceRequest;
}

/** Detectar si un fallo proviene de una petición cancelada. */
export function isAbortError(cause: unknown): boolean {
  return (
    isHttpRequestCancelled(cause) ||
    (cause instanceof DOMException && cause.name === "AbortError")
  );
}
