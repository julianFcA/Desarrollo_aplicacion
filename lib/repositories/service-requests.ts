import { ObjectId, type UpdateFilter } from "mongodb";

import {
  SERVICE_REQUESTS_COLLECTION,
  type ServiceRequestDocument,
  type ServiceRequestStatus,
} from "@/lib/models";

import { getDatabase } from "./database";
import { findPetByIdForOwner } from "./pets";
import { providerOffersService } from "./provider-services";
import { findUserById } from "./users";

/**
 * Datos que aporta la capa de API al crear una solicitud.
 *
 * `_id`, `userId`, `createdAt` y `updatedAt` quedan fuera a propósito:
 * `userId` lo pasa `createServiceRequest` desde la sesión HTTP-only, nunca el
 * cliente, y las fechas las administra esta capa de persistencia.
 */
export type NewServiceRequest = Omit<
  ServiceRequestDocument,
  "_id" | "userId" | "createdAt" | "updatedAt"
>;

/**
 * Campos que la aplicación puede actualizar en una solicitud.
 * `userId`, `petId`, `serviceId` y `providerId` quedan fuera: una solicitud no
 * cambia de propietario, mascota, servicio ni proveedor.
 *
 * `null` en un campo opcional significa eliminarlo del documento (`$unset`),
 * no almacenar `null`.
 */
export type ServiceRequestUpdate = {
  status?: ServiceRequestStatus;
  scheduledAt?: Date | null;
  notes?: string | null;
};

/** Referencias que debe cumplir una solicitud válida (`docs/database.md` §8). */
export type ServiceRequestTarget = {
  /** Usuario autenticado; proviene de la sesión, nunca del cliente. */
  userId: ObjectId;
  petId: ObjectId;
  serviceId: ObjectId;
  providerId: ObjectId;
};

/**
 * Motivo por el que una solicitud no cumple las reglas de dominio:
 *
 * - `user_not_found`: el usuario no existe.
 * - `pet_not_found`: la mascota no existe, no pertenece al usuario o está
 *   desactivada (`pets.active: false`).
 * - `provider_service_not_available`: el servicio no existe o está inactivo, el
 *   proveedor no existe o está inactivo, o no hay una relación activa en
 *   `providerServices` para esa combinación.
 */
export type ServiceRequestValidationFailure =
  | "user_not_found"
  | "pet_not_found"
  | "provider_service_not_available";

export type ServiceRequestValidationResult =
  | { valid: true }
  | { valid: false; reason: ServiceRequestValidationFailure };

async function getServiceRequestsCollection() {
  const db = await getDatabase();
  return db.collection<ServiceRequestDocument>(SERVICE_REQUESTS_COLLECTION);
}

/**
 * Validar que una solicitud puede crearse:
 *
 * 1. el usuario existe;
 * 2. la mascota pertenece al usuario y está activa;
 * 3. el servicio existe y está activo;
 * 4. el proveedor existe y está activo;
 * 5. el proveedor ofrece ese servicio mediante un `ProviderService` activo.
 *
 * Las reglas 3–5 se delegan en `providerOffersService`
 * (`lib/repositories/provider-services.ts`), que exige
 * `providerServices.active && Provider.active && Service.active`; esa lógica no
 * se duplica aquí. `userId` debe provenir de la sesión autenticada.
 *
 * No escribe nada: la API de creación debe llamarla antes de
 * `createServiceRequest`.
 */
export async function validateServiceRequestTarget(
  target: ServiceRequestTarget
): Promise<ServiceRequestValidationResult> {
  const { userId, petId, serviceId, providerId } = target;

  const [user, pet, offersService] = await Promise.all([
    findUserById(userId),
    findPetByIdForOwner(userId, petId),
    providerOffersService(providerId, serviceId),
  ]);

  if (!user) {
    return { valid: false, reason: "user_not_found" };
  }

  if (!pet) {
    return { valid: false, reason: "pet_not_found" };
  }

  if (!offersService) {
    return { valid: false, reason: "provider_service_not_available" };
  }

  return { valid: true };
}

/**
 * Buscar una solicitud del usuario autenticado.
 *
 * El filtro incluye `userId` además de `_id`, así que una solicitud de otro
 * usuario es indistinguible de una inexistente: el llamador recibe `null` y
 * responde 404 sin revelar recursos ajenos. No se exponen documentos de otros
 * usuarios ni campos internos de autenticación.
 */
export async function findServiceRequestByIdForUser(
  userId: ObjectId,
  id: ObjectId
): Promise<ServiceRequestDocument | null> {
  const requests = await getServiceRequestsCollection();
  return requests.findOne({ _id: id, userId });
}

/**
 * Listar las solicitudes de un usuario (`serviceRequests.userId → users._id`).
 * Las referencias a mascota, servicio y proveedor se mantienen por `ObjectId`.
 */
export async function findServiceRequestsByUserId(
  userId: ObjectId
): Promise<ServiceRequestDocument[]> {
  const requests = await getServiceRequestsCollection();
  return requests.find({ userId }).toArray();
}

/**
 * Crear una solicitud de servicio.
 *
 * `userId` se recibe aparte y debe venir de la sesión HTTP-only; el resto de
 * datos (mascota, servicio, proveedor, estado, fecha y notas) llega de la API.
 * El llamador debe haber validado antes con `validateServiceRequestTarget`.
 *
 * El documento nace con `createdAt = updatedAt = now`; las fechas se persisten
 * como `Date` y las referencias como `ObjectId`.
 */
export async function createServiceRequest(
  userId: ObjectId,
  data: NewServiceRequest
): Promise<ServiceRequestDocument> {
  const requests = await getServiceRequestsCollection();
  const now = new Date();
  const request: ServiceRequestDocument = {
    ...data,
    _id: new ObjectId(),
    userId,
    createdAt: now,
    updatedAt: now,
  };

  await requests.insertOne(request);
  return request;
}

/**
 * Actualizar el estado, la fecha programada o las notas de una solicitud del
 * usuario autenticado.
 *
 * `ServiceRequestUpdate` no incluye `userId`, `petId`, `serviceId` ni
 * `providerId`, así que una solicitud no puede transferirse ni cambiar de
 * mascota, servicio o proveedor. El filtro incluye `userId` para que un usuario
 * no pueda modificar solicitudes ajenas.
 *
 * `scheduledAt: null` y `notes: null` eliminan el campo con `$unset`; no se
 * almacena `null`. Solo se escribe si el valor difiere del actual: si no hay
 * cambios efectivos se devuelve el documento sin modificar `updatedAt`.
 *
 * Devuelve el documento resultante, o `null` si el `_id` no existe o pertenece
 * a otro usuario.
 */
export async function updateServiceRequestForUser(
  userId: ObjectId,
  id: ObjectId,
  updates: ServiceRequestUpdate
): Promise<ServiceRequestDocument | null> {
  const requests = await getServiceRequestsCollection();
  const current = await requests.findOne({ _id: id, userId });

  if (!current) {
    return null;
  }

  const fields: Partial<
    Pick<
      ServiceRequestDocument,
      "status" | "scheduledAt" | "notes" | "updatedAt"
    >
  > = {};
  const unsets: Partial<Record<"scheduledAt" | "notes", "">> = {};

  if (updates.status !== undefined && updates.status !== current.status) {
    fields.status = updates.status;
  }

  if (updates.scheduledAt !== undefined) {
    if (updates.scheduledAt === null) {
      if (current.scheduledAt != null) unsets.scheduledAt = "";
    } else if (
      current.scheduledAt == null ||
      current.scheduledAt.getTime() !== updates.scheduledAt.getTime()
    ) {
      fields.scheduledAt = updates.scheduledAt;
    }
  }

  if (updates.notes !== undefined) {
    if (updates.notes === null) {
      if (current.notes != null) unsets.notes = "";
    } else if (current.notes !== updates.notes) {
      fields.notes = updates.notes;
    }
  }

  const hasFields = Object.keys(fields).length > 0;
  const hasUnsets = Object.keys(unsets).length > 0;

  if (!hasFields && !hasUnsets) {
    return current;
  }

  const update: UpdateFilter<ServiceRequestDocument> = {
    $set: { ...fields, updatedAt: new Date() },
  };

  if (hasUnsets) {
    update.$unset = unsets;
  }

  return requests.findOneAndUpdate({ _id: id, userId }, update, {
    returnDocument: "after",
  });
}
