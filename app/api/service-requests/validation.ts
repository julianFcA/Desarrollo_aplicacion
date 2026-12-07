import { ObjectId } from "mongodb";

import {
  SERVICE_REQUEST_STATUSES,
  type ServiceRequestStatus,
} from "@/lib/models";
import type {
  NewServiceRequest,
  ServiceRequestUpdate,
} from "@/lib/repositories/service-requests";

/**
 * Validación manual del cuerpo de `POST /api/service-requests`.
 * Sigue el mismo enfoque que `app/api/pets/validation.ts`: sin dependencias de
 * esquemas, devolviendo un resultado discriminado con el dato listo para el
 * repository o el mensaje para el cliente.
 */
export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/**
 * Campos que acepta `POST /api/service-requests`. `userId` no está: lo
 * determina la sesión, nunca el cliente.
 */
const CREATE_FIELDS = [
  "petId",
  "serviceId",
  "providerId",
  "scheduledAt",
  "notes",
] as const;

/**
 * Campos que administra el servidor: nunca se aceptan desde el cliente.
 * `userId` lo aporta la sesión; `status` lo fija el Route Handler en `pending`;
 * `_id`, `createdAt` y `updatedAt` los administra la capa de persistencia.
 */
const MANAGED_FIELDS = [
  "_id",
  "userId",
  "status",
  "createdAt",
  "updatedAt",
] as const;

const MANAGED_FIELDS_LABEL = MANAGED_FIELDS.map(
  (field) => `"${field}"`
).join(", ");

/** Campos actualizables por `PATCH /api/service-requests/[id]`. */
const UPDATE_FIELDS = ["status", "scheduledAt", "notes"] as const;

/**
 * Campos que nunca puede modificar el cliente mediante PATCH.
 * `id` es la representación pública de `_id`; el resto son referencias,
 * marcas de tiempo o datos administrados por el servidor.
 */
const UPDATE_IMMUTABLE_FIELDS = [
  "id",
  "_id",
  "userId",
  "petId",
  "serviceId",
  "providerId",
  "createdAt",
  "updatedAt",
] as const;

const UPDATE_IMMUTABLE_FIELDS_LABEL = UPDATE_IMMUTABLE_FIELDS.map(
  (field) => `"${field}"`
).join(", ");

const UPDATE_FIELDS_ERROR = `La solicitud debe incluir al menos un campo actualizable: ${UPDATE_FIELDS.join(", ")}.`;

/**
 * Máquina de estados de `ServiceRequest`.
 *
 * Enviar el mismo estado no es una transición: se trata aparte como no-op.
 */
export const SERVICE_REQUEST_STATUS_TRANSITIONS: Record<
  ServiceRequestStatus,
  readonly ServiceRequestStatus[]
> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

/** Comprobar si `to` es un destino válido desde `from` (el mismo estado es no-op). */
export function canTransitionServiceRequestStatus(
  from: ServiceRequestStatus,
  to: ServiceRequestStatus
): boolean {
  return (
    from === to || SERVICE_REQUEST_STATUS_TRANSITIONS[from].includes(to)
  );
}

const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Convertir un identificador del body a `ObjectId`.
 * Devuelve `null` cuando el texto no es un ObjectId de 24 dígitos hexadecimales,
 * para no enviar una consulta inválida al repository.
 */
export function parseObjectId(value: string): ObjectId | null {
  if (!OBJECT_ID_PATTERN.test(value)) return null;
  return new ObjectId(value);
}

/** Leer el cuerpo JSON de la petición sin asumir su forma. */
export async function readJsonBody(
  request: Request
): Promise<ValidationResult<Record<string, unknown>>> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return fail("El cuerpo de la solicitud debe ser un JSON válido.");
  }

  if (!isRecord(body)) {
    return fail("El cuerpo de la solicitud debe ser un objeto JSON.");
  }

  return { ok: true, data: body };
}

function readObjectId(
  value: unknown,
  field: string
): ValidationResult<ObjectId> {
  if (typeof value !== "string") {
    return fail(`El campo "${field}" es obligatorio y debe ser un texto.`);
  }

  const id = parseObjectId(value);

  if (!id) {
    return fail(
      `El campo "${field}" debe ser un ObjectId de MongoDB válido (24 caracteres hexadecimales).`
    );
  }

  return { ok: true, data: id };
}

function readScheduledAt(value: unknown): ValidationResult<Date> {
  if (typeof value !== "string") {
    return fail(
      'El campo "scheduledAt" debe ser una fecha en formato ISO 8601 (texto).'
    );
  }

  const scheduledAt = new Date(value);

  if (Number.isNaN(scheduledAt.getTime())) {
    return fail('El campo "scheduledAt" no es una fecha válida.');
  }

  return { ok: true, data: scheduledAt };
}

function readNotes(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return fail('El campo "notes" debe ser un texto.');
  }

  const notes = value.trim();

  if (notes === "") {
    return fail('El campo "notes" no puede estar vacío.');
  }

  return { ok: true, data: notes };
}

/** Rechazar campos administrados por el servidor y campos desconocidos. */
function checkFields(body: Record<string, unknown>): string | null {
  const managed = MANAGED_FIELDS.find((field) => field in body);

  if (managed) {
    return `El campo "${managed}" no puede enviarse: ${MANAGED_FIELDS_LABEL} los administra el servidor.`;
  }

  const unknown = Object.keys(body).find(
    (field) => !(CREATE_FIELDS as readonly string[]).includes(field)
  );

  if (unknown) {
    return `El campo "${unknown}" no está permitido.`;
  }

  return null;
}

/** Rechazar campos inmutables y desconocidos en `PATCH`. */
function checkUpdateFields(body: Record<string, unknown>): string | null {
  const immutable = UPDATE_IMMUTABLE_FIELDS.find((field) => field in body);

  if (immutable) {
    return `El campo "${immutable}" no puede enviarse: es inmutable. Los campos inmutables son: ${UPDATE_IMMUTABLE_FIELDS_LABEL}.`;
  }

  const unknown = Object.keys(body).find(
    (field) => !(UPDATE_FIELDS as readonly string[]).includes(field)
  );

  if (unknown) {
    return `El campo "${unknown}" no está permitido.`;
  }

  return null;
}

function readUpdateScheduledAt(
  value: unknown
): ValidationResult<Date | null> {
  if (value === null) return { ok: true, data: null };

  return readScheduledAt(value);
}

function readUpdateNotes(value: unknown): ValidationResult<string | null> {
  if (value === null) return { ok: true, data: null };

  return readNotes(value);
}

/**
 * Validar el cuerpo de `POST /api/service-requests` y devolver las referencias
 * como `ObjectId`, la fecha programada como `Date` y las notas como texto.
 *
 * `userId` y `status` no forman parte del resultado: los añade el Route Handler
 * (sesión y `"pending"` respectivamente).
 */
export function parseNewServiceRequest(
  body: Record<string, unknown>
): ValidationResult<Omit<NewServiceRequest, "status">> {
  const fieldsError = checkFields(body);
  if (fieldsError) return fail(fieldsError);

  const petId = readObjectId(body.petId, "petId");
  if (!petId.ok) return petId;

  const serviceId = readObjectId(body.serviceId, "serviceId");
  if (!serviceId.ok) return serviceId;

  const providerId = readObjectId(body.providerId, "providerId");
  if (!providerId.ok) return providerId;

  const data: Omit<NewServiceRequest, "status"> = {
    petId: petId.data,
    serviceId: serviceId.data,
    providerId: providerId.data,
  };

  if (body.scheduledAt !== undefined) {
    const scheduledAt = readScheduledAt(body.scheduledAt);
    if (!scheduledAt.ok) return scheduledAt;
    data.scheduledAt = scheduledAt.data;
  }

  if (body.notes !== undefined) {
    const notes = readNotes(body.notes);
    if (!notes.ok) return notes;
    data.notes = notes.data;
  }

  return { ok: true, data };
}

/**
 * Validar la estructura de `PATCH /api/service-requests/[id]`.
 *
 * Acepta únicamente `status`, `scheduledAt` y `notes`. No conoce el estado
 * actual del documento: las reglas que dependen de él se aplican después con
 * `validateServiceRequestUpdateForCurrentState`.
 */
export function parseServiceRequestUpdate(
  body: Record<string, unknown>
): ValidationResult<ServiceRequestUpdate> {
  const fieldsError = checkUpdateFields(body);
  if (fieldsError) return fail(fieldsError);

  const data: ServiceRequestUpdate = {};

  if (body.status !== undefined) {
    if (
      typeof body.status !== "string" ||
      !(SERVICE_REQUEST_STATUSES as readonly string[]).includes(body.status)
    ) {
      return fail(
        `El campo "status" debe ser uno de: ${SERVICE_REQUEST_STATUSES.join(", ")}.`
      );
    }

    data.status = body.status as ServiceRequestStatus;
  }

  if (body.scheduledAt !== undefined) {
    const scheduledAt = readUpdateScheduledAt(body.scheduledAt);
    if (!scheduledAt.ok) return scheduledAt;
    data.scheduledAt = scheduledAt.data;
  }

  if (body.notes !== undefined) {
    const notes = readUpdateNotes(body.notes);
    if (!notes.ok) return notes;
    data.notes = notes.data;
  }

  if (Object.keys(data).length === 0) return fail(UPDATE_FIELDS_ERROR);

  return { ok: true, data };
}

/**
 * Aplicar las reglas que dependen del estado actual de la solicitud:
 *
 * - `status` solo puede cambiar a un destino permitido por la máquina de
 *   estados (el mismo estado es un no-op válido);
 * - `scheduledAt` solo se modifica en `pending`;
 * - `notes` solo se modifica en `pending` o `confirmed`.
 */
export function validateServiceRequestUpdateForCurrentState(
  currentStatus: ServiceRequestStatus,
  update: ServiceRequestUpdate
): ValidationResult<ServiceRequestUpdate> {
  if (
    update.status !== undefined &&
    !canTransitionServiceRequestStatus(currentStatus, update.status)
  ) {
    return fail(
      `Transición de estado no permitida: ${currentStatus} → ${update.status}.`
    );
  }

  if (update.scheduledAt !== undefined && currentStatus !== "pending") {
    return fail(
      'El campo "scheduledAt" solo puede modificarse mientras la solicitud está pendiente.'
    );
  }

  if (
    update.notes !== undefined &&
    currentStatus !== "pending" &&
    currentStatus !== "confirmed"
  ) {
    return fail(
      'El campo "notes" solo puede modificarse mientras la solicitud está pendiente o confirmada.'
    );
  }

  return { ok: true, data: update };
}
