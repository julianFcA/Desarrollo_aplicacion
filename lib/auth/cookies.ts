import { cookies } from "next/headers";

import { SESSION_COOKIE_NAME } from "./cookie-name";

/** Nombre de la cookie que transporta el token de sesión. */
export { SESSION_COOKIE_NAME };

const SECONDS_PER_DAY = 24 * 60 * 60;

/** Duración de una sesión normal: 7 días. */
export const SESSION_DURATION_SECONDS = 7 * SECONDS_PER_DAY;

/** Duración de una sesión con "Recordarme": 30 días. */
export const SESSION_REMEMBER_DURATION_SECONDS = 30 * SECONDS_PER_DAY;

/** Duración en segundos según el modo "Recordarme". */
export function sessionDurationSeconds(remember = false): number {
  return remember ? SESSION_REMEMBER_DURATION_SECONDS : SESSION_DURATION_SECONDS;
}

/**
 * Atributos compartidos por escritura y borrado.
 * `secure` solo en producción para permitir desarrollo sobre HTTP en localhost.
 */
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
} as const;

/** Escribir la cookie de sesión con el token recién creado. */
export async function setSessionCookie(
  token: string,
  remember = false
): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: sessionDurationSeconds(remember),
  });
}

/**
 * Eliminar la cookie de sesión.
 * Se reescribe vacía con los mismos atributos y `maxAge: 0`; si los atributos
 * no coinciden con los de escritura, el navegador conserva la cookie.
 */
export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: 0,
  });
}
