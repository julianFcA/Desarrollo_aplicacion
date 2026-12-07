/**
 * Validación manual de los cuerpos de `/api/auth/*`.
 *
 * Sigue el mismo enfoque que `app/api/pets/validation.ts`: sin dependencias de
 * esquemas, devolviendo un resultado discriminado con el dato listo para la
 * capa de autenticación o el mensaje para el cliente.
 */
export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/** Longitud mínima de contraseña al registrarse. */
export const PASSWORD_MIN_LENGTH = 8;

/** Límite de bcrypt: solo considera los primeros 72 caracteres. */
export const PASSWORD_MAX_LENGTH = 72;

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 80;
const EMAIL_MAX_LENGTH = 254;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Campos administrados por el servidor: nunca se aceptan desde el cliente. */
const MANAGED_FIELDS = [
  "_id",
  "passwordHash",
  "role",
  "createdAt",
  "updatedAt",
] as const;

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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

/**
 * Forma canónica del email usada al registrar y al iniciar sesión.
 * La persistencia (`findUserByEmail`) compara de forma exacta, así que ambos
 * flujos deben normalizar antes de consultar y antes de escribir.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Rechazar campos administrados por el servidor y campos desconocidos.
 * Los campos administrados se comprueban primero para devolver un mensaje
 * específico en lugar de "campo no permitido".
 */
function checkFields(
  body: Record<string, unknown>,
  allowed: readonly string[]
): string | null {
  const managed = MANAGED_FIELDS.find((field) => field in body);

  if (managed) {
    const label = MANAGED_FIELDS.map((field) => `"${field}"`).join(", ");

    return `El campo "${managed}" no puede enviarse: ${label} los administra el servidor.`;
  }

  const unknown = Object.keys(body).find((field) => !allowed.includes(field));

  if (unknown) {
    return `El campo "${unknown}" no está permitido.`;
  }

  return null;
}

function readName(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return fail('El campo "name" debe ser un texto.');
  }

  const name = value.trim();

  if (name.length < NAME_MIN_LENGTH || name.length > NAME_MAX_LENGTH) {
    return fail(
      `El campo "name" debe tener entre ${NAME_MIN_LENGTH} y ${NAME_MAX_LENGTH} caracteres.`
    );
  }

  return { ok: true, data: name };
}

function readEmail(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return fail('El campo "email" debe ser un texto.');
  }

  const email = normalizeEmail(value);

  if (email === "") {
    return fail('El campo "email" es obligatorio.');
  }

  if (email.length > EMAIL_MAX_LENGTH) {
    return fail(
      `El campo "email" no puede superar los ${EMAIL_MAX_LENGTH} caracteres.`
    );
  }

  if (!EMAIL_PATTERN.test(email)) {
    return fail('El campo "email" no es un correo electrónico válido.');
  }

  return { ok: true, data: email };
}

function readRegistrationPassword(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return fail('El campo "password" debe ser un texto.');
  }

  if (value.length < PASSWORD_MIN_LENGTH) {
    return fail(
      `El campo "password" debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`
    );
  }

  if (value.length > PASSWORD_MAX_LENGTH) {
    return fail(
      `El campo "password" no puede superar los ${PASSWORD_MAX_LENGTH} caracteres.`
    );
  }

  return { ok: true, data: value };
}

/**
 * En el login solo se exige que la contraseña sea un texto no vacío: las
 * reglas de fortaleza corresponden al registro, y una cuenta antigua con una
 * contraseña más corta debe poder iniciar sesión.
 */
function readLoginPassword(value: unknown): ValidationResult<string> {
  if (typeof value !== "string" || value === "") {
    return fail('El campo "password" es obligatorio.');
  }

  return { ok: true, data: value };
}

export interface RegistrationInput {
  name: string;
  email: string;
  password: string;
}

/** Validar el cuerpo de `POST /api/auth/register`. */
export function parseRegistration(
  body: Record<string, unknown>
): ValidationResult<RegistrationInput> {
  const fieldsError = checkFields(body, ["name", "email", "password"]);
  if (fieldsError) return fail(fieldsError);

  const name = readName(body.name);
  if (!name.ok) return name;

  const email = readEmail(body.email);
  if (!email.ok) return email;

  const password = readRegistrationPassword(body.password);
  if (!password.ok) return password;

  return {
    ok: true,
    data: { name: name.data, email: email.data, password: password.data },
  };
}

export interface LoginInput {
  email: string;
  password: string;
  remember: boolean;
}

/** Validar el cuerpo de `POST /api/auth/login`. */
export function parseLogin(
  body: Record<string, unknown>
): ValidationResult<LoginInput> {
  const fieldsError = checkFields(body, ["email", "password", "remember"]);
  if (fieldsError) return fail(fieldsError);

  if (body.remember !== undefined && typeof body.remember !== "boolean") {
    return fail('El campo "remember" debe ser un booleano.');
  }

  const email = readEmail(body.email);
  if (!email.ok) return email;

  const password = readLoginPassword(body.password);
  if (!password.ok) return password;

  return {
    ok: true,
    data: {
      email: email.data,
      password: password.data,
      remember: body.remember === true,
    },
  };
}
