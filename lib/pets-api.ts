import {
  PET_SPECIES,
  type Pet,
  type PetPayload,
  type PetSpecies,
} from "@/lib/pets";
import {
  apiClient,
  getHttpErrorDetails,
  isHttpRequestCancelled,
} from "@/lib/http-client";

/**
 * Error de la API de mascotas.
 *
 * Conserva el `status` HTTP para que la vista pueda distinguir un 401 (sesión
 * vencida) de un 404 (la mascota ya no existe) sin inspeccionar el mensaje.
 */
export class PetsApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "PetsApiError";
    this.status = status;
  }
}

function toDateString(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Normalizar un documento de `/api/pets` al modelo del cliente.
 *
 * El servidor serializa `_id` como texto hexadecimal y las fechas como ISO
 * 8601. Los campos derivados del servidor (`ownerId`, `active`, `deletedAt`)
 * no se copian: el cliente no los necesita ni puede enviarlos.
 */
function toPet(value: unknown): Pet | null {
  if (typeof value !== "object" || value === null) return null;

  const document = value as Record<string, unknown>;

  const id =
    typeof document._id === "string"
      ? document._id
      : typeof document.id === "string"
        ? document.id
        : null;

  if (!id || typeof document.name !== "string") return null;

  const species = PET_SPECIES.includes(document.species as PetSpecies)
    ? (document.species as PetSpecies)
    : "other";

  return {
    id,
    name: document.name,
    species,
    breed: typeof document.breed === "string" ? document.breed : null,
    birthDate: toDateString(document.birthDate),
    gender:
      document.gender === "male" || document.gender === "female"
        ? document.gender
        : null,
    weight:
      typeof document.weight === "number" && Number.isFinite(document.weight)
        ? document.weight
        : null,
    photoUrl:
      typeof document.photoUrl === "string" && document.photoUrl !== ""
        ? document.photoUrl
        : null,
    createdAt: toDateString(document.createdAt) ?? "",
    updatedAt: toDateString(document.updatedAt) ?? "",
  };
}

function parseError(error: unknown): PetsApiError {
  if (isHttpRequestCancelled(error)) throw error;

  const { status, data } = getHttpErrorDetails(error);
  let message = "No pudimos completar la operación. Inténtalo de nuevo.";

  if (isRecord(data) && typeof data.error === "string") {
    message = data.error;
  }

  if (status === 401) {
    message =
      "Tu sesión expiró. Inicia sesión de nuevo para gestionar tus mascotas.";
  }

  return new PetsApiError(message, status);
}

async function requestJson(
  path: string,
  init?: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    data?: unknown;
    signal?: AbortSignal;
  },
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
    throw parseError(error);
  }
}

/**
 * `GET /api/pets` — mascotas activas del usuario autenticado.
 *
 * La cookie de sesión HTTP-only viaja con la petición; el cliente no envía ni
 * puede elegir el propietario.
 */
export async function fetchPets(signal?: AbortSignal): Promise<Pet[]> {
  const data = await requestJson("/api/pets", { method: "GET", signal });

  if (!Array.isArray(data)) return [];

  return data
    .map(toPet)
    .filter((pet): pet is Pet => pet !== null);
}

/** `POST /api/pets` — registrar una mascota. */
export async function createPet(payload: PetPayload): Promise<Pet> {
  const data = await requestJson("/api/pets", {
    method: "POST",
    data: payload,
  });

  const pet = toPet(data);

  if (!pet) {
    throw new PetsApiError("Respuesta inesperada del servidor.", 500);
  }

  return pet;
}

/** `PATCH /api/pets/[id]` — actualizar los campos editables de una mascota. */
export async function updatePet(
  id: string,
  payload: PetPayload,
): Promise<Pet> {
  const data = await requestJson(`/api/pets/${encodeURIComponent(id)}`, {
    method: "PATCH",
    data: payload,
  });

  const pet = toPet(data);

  if (!pet) {
    throw new PetsApiError("Respuesta inesperada del servidor.", 500);
  }

  return pet;
}

/**
 * `DELETE /api/pets/[id]` — eliminación lógica en el servidor.
 * La mascota deja de aparecer en el listado porque queda `active: false`.
 */
export async function deletePet(id: string): Promise<void> {
  await requestJson(`/api/pets/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
