import { ObjectId } from "mongodb";

import {
  PET_GENDERS,
  PET_SPECIES,
  type PetGender,
  type PetSpecies,
} from "@/lib/models";
import type { NewPet, PetUpdate } from "@/lib/repositories/pets";

/** Resultado de una validación: el dato listo para el repository o el mensaje para el cliente. */
export type ValidationResult<T> = { ok: true; data: T } | { ok: false; error: string };

/**
 * Campos que acepta `POST /api/pets`. El propietario no está: lo determina la
 * sesión en el Route Handler (`requireUser()`), nunca el cliente.
 */
const CREATE_FIELDS = [
  "name",
  "species",
  "breed",
  "birthDate",
  "gender",
  "weight",
  "photoUrl",
] as const;

/** Campos actualizables por `PATCH /api/pets/[id]` (los mismos de `PetUpdate`). */
const UPDATE_FIELDS = [
  "name",
  "species",
  "breed",
  "birthDate",
  "gender",
  "weight",
  "photoUrl",
] as const;

/**
 * Campos que administra el servidor: nunca se aceptan desde el cliente.
 * `ownerId` lo aporta la sesión y el resto la capa de persistencia.
 */
const MANAGED_FIELDS = [
  "_id",
  "ownerId",
  "active",
  "deletedAt",
  "createdAt",
  "updatedAt",
] as const;

const MANAGED_FIELDS_LABEL = MANAGED_FIELDS.map((field) => `"${field}"`).join(", ");

const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Convertir un identificador de la URL a `ObjectId`.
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

function readName(value: unknown): ValidationResult<string> {
  if (typeof value !== "string" || value.trim() === "") {
    return fail('El campo "name" es obligatorio y debe ser un texto no vacío.');
  }

  return { ok: true, data: value.trim() };
}

function readSpecies(value: unknown): ValidationResult<PetSpecies> {
  if (typeof value !== "string" || !(PET_SPECIES as readonly string[]).includes(value)) {
    return fail(`El campo "species" debe ser uno de: ${PET_SPECIES.join(", ")}.`);
  }

  return { ok: true, data: value as PetSpecies };
}

function readGender(value: unknown): ValidationResult<PetGender> {
  if (typeof value !== "string" || !(PET_GENDERS as readonly string[]).includes(value)) {
    return fail(`El campo "gender" debe ser uno de: ${PET_GENDERS.join(", ")}.`);
  }

  return { ok: true, data: value as PetGender };
}

function readString(value: unknown, field: string): ValidationResult<string> {
  if (typeof value !== "string") {
    return fail(`El campo "${field}" debe ser un texto.`);
  }

  return { ok: true, data: value };
}

function readWeight(value: unknown): ValidationResult<number> {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fail('El campo "weight" debe ser un número válido.');
  }

  return { ok: true, data: value };
}

function readBirthDate(value: unknown): ValidationResult<Date> {
  if (typeof value !== "string") {
    return fail('El campo "birthDate" debe ser una fecha en formato ISO 8601 (texto).');
  }

  const birthDate = new Date(value);

  if (Number.isNaN(birthDate.getTime())) {
    return fail('El campo "birthDate" no es una fecha válida.');
  }

  return { ok: true, data: birthDate };
}

/** Rechazar campos administrados por la persistencia y campos desconocidos. */
function checkFields(
  body: Record<string, unknown>,
  allowed: readonly string[]
): string | null {
  const managed = MANAGED_FIELDS.find((field) => field in body);

  if (managed) {
    return `El campo "${managed}" no puede enviarse: ${MANAGED_FIELDS_LABEL} los administra el servidor.`;
  }

  const unknown = Object.keys(body).find((field) => !allowed.includes(field));

  if (unknown) {
    return `El campo "${unknown}" no está permitido.`;
  }

  return null;
}

const updateFieldsError = `La solicitud debe incluir al menos un campo actualizable: ${UPDATE_FIELDS.join(", ")}.`;

/** Leer los campos opcionales compartidos por creación y actualización. */
function readOptionalFields(
  body: Record<string, unknown>
): ValidationResult<PetUpdate> {
  const fields: PetUpdate = {};

  if (body.breed !== undefined) {
    const breed = readString(body.breed, "breed");
    if (!breed.ok) return breed;
    fields.breed = breed.data;
  }

  if (body.birthDate !== undefined) {
    const birthDate = readBirthDate(body.birthDate);
    if (!birthDate.ok) return birthDate;
    fields.birthDate = birthDate.data;
  }

  if (body.gender !== undefined) {
    const gender = readGender(body.gender);
    if (!gender.ok) return gender;
    fields.gender = gender.data;
  }

  if (body.weight !== undefined) {
    const weight = readWeight(body.weight);
    if (!weight.ok) return weight;
    fields.weight = weight.data;
  }

  if (body.photoUrl !== undefined) {
    const photoUrl = readString(body.photoUrl, "photoUrl");
    if (!photoUrl.ok) return photoUrl;
    fields.photoUrl = photoUrl.data;
  }

  return { ok: true, data: fields };
}

/**
 * Validar el cuerpo de `POST /api/pets` y devolver los campos propios de la
 * mascota. `ownerId` no forma parte del resultado: lo añade el Route Handler
 * con el usuario autenticado.
 */
export function parseNewPet(
  body: Record<string, unknown>
): ValidationResult<Omit<NewPet, "ownerId">> {
  const fieldsError = checkFields(body, CREATE_FIELDS);
  if (fieldsError) return fail(fieldsError);

  const name = readName(body.name);
  if (!name.ok) return name;

  const species = readSpecies(body.species);
  if (!species.ok) return species;

  const optional = readOptionalFields(body);
  if (!optional.ok) return optional;

  return {
    ok: true,
    data: {
      name: name.data,
      species: species.data,
      ...optional.data,
    },
  };
}

/** Validar el cuerpo de `PATCH /api/pets/[id]` y devolver solo los campos de `PetUpdate`. */
export function parsePetUpdate(
  body: Record<string, unknown>
): ValidationResult<PetUpdate> {
  const fieldsError = checkFields(body, UPDATE_FIELDS);
  if (fieldsError) return fail(fieldsError);

  if (!UPDATE_FIELDS.some((field) => body[field] !== undefined)) {
    return fail(updateFieldsError);
  }

  const fields: PetUpdate = {};

  if (body.name !== undefined) {
    const name = readName(body.name);
    if (!name.ok) return name;
    fields.name = name.data;
  }

  if (body.species !== undefined) {
    const species = readSpecies(body.species);
    if (!species.ok) return species;
    fields.species = species.data;
  }

  const optional = readOptionalFields(body);
  if (!optional.ok) return optional;

  return { ok: true, data: { ...fields, ...optional.data } };
}
