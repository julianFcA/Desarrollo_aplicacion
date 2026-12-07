import { PET_SPECIES, type PetGender, type PetSpecies } from "@/lib/models/pet";

export { PET_SPECIES };
export type { PetGender, PetSpecies };

/** Etiqueta de interfaz para cada especie del modelo (`docs/database.md` §5.5). */
export const PET_SPECIES_LABELS: Record<PetSpecies, string> = {
  dog: "Canino",
  cat: "Felino",
  other: "Otra",
};

/**
 * Mascota tal como la consume la aplicación: la respuesta de `/api/pets`
 * normalizada por `lib/pets-api.ts`.
 *
 * `id` es el `_id` de MongoDB y `createdAt`/`updatedAt` llegan en ISO 8601.
 * El propietario no forma parte del modelo del cliente: lo resuelve la sesión
 * en el servidor y nunca se envía desde el navegador.
 */
export interface Pet {
  id: string;
  name: string;
  species: PetSpecies;
  breed: string | null;
  birthDate: string | null;
  gender: PetGender | null;
  weight: number | null;
  photoUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Campos que el cliente puede enviar al crear o editar una mascota.
 *
 * `_id`, `ownerId`, `active`, `deletedAt`, `createdAt` y `updatedAt` quedan
 * fuera a propósito: los administra el servidor.
 */
export interface PetPayload {
  name: string;
  species: PetSpecies;
  breed?: string;
  birthDate?: string;
  gender?: PetGender;
  weight?: number;
  photoUrl?: string;
}

/**
 * `2026-11-12` o su ISO completo → `[2026, 11, 12]`.
 * Se lee el texto y no `new Date(value)` para no desplazar el día por la zona
 * horaria al comparar con la fecha local de hoy.
 */
function parseDateParts(
  value: string | null | undefined,
): [number, number, number] | null {
  if (!value) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  return [year, month, day];
}

/** Meses cumplidos desde `birthDate`; `null` si no hay fecha válida. */
function ageInMonths(birthDate: string | null | undefined): number | null {
  const parts = parseDateParts(birthDate);
  if (!parts) return null;

  const [year, month, day] = parts;
  const now = new Date();

  let months = (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month);
  if (now.getDate() < day) months -= 1;

  return Math.max(0, months);
}

/** Años cumplidos de la mascota; `null` si no tiene `birthDate`. */
export function petAgeYears(
  birthDate: string | null | undefined,
): number | null {
  const months = ageInMonths(birthDate);
  return months === null ? null : Math.floor(months / 12);
}

/** `3 años`, `5 meses`, `Menos de 1 mes` o `Edad no registrada`. */
export function formatPetAge(pet: Pick<Pet, "birthDate">): string {
  const months = ageInMonths(pet.birthDate);
  if (months === null) return "Edad no registrada";

  if (months >= 12) {
    const years = Math.floor(months / 12);
    return `${years} ${years === 1 ? "año" : "años"}`;
  }

  if (months >= 1) return `${months} ${months === 1 ? "mes" : "meses"}`;

  return "Menos de 1 mes";
}

/** `"Golden Retriever · 3 años"` (resumen de una línea). */
export function describePet(pet: Pet): string {
  return [pet.breed?.trim(), formatPetAge(pet)]
    .filter((part): part is string => Boolean(part))
    .join(" · ");
}

/**
 * Fecha de nacimiento (`YYYY-MM-DD`) a partir de la edad en años del
 * formulario. El modelo guarda `birthDate`, no una edad numérica.
 */
export function birthDateFromAgeYears(age: number): string {
  const years = Number.isFinite(age) ? Math.max(0, Math.round(age)) : 0;
  const now = new Date();
  const date = new Date(now.getFullYear() - years, now.getMonth(), now.getDate());

  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

const MONTHS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;

/**
 * `2026-11-12` o su ISO completo → `12 nov 2026` (formato determinista, sin
 * depender del ICU/locale del runtime).
 */
export function formatRegisteredAt(isoDate: string): string {
  const [yearText, monthText, dayText] = isoDate.slice(0, 10).split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return isoDate;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return isoDate;

  return `${day} ${MONTHS[month - 1]} ${year}`;
}
