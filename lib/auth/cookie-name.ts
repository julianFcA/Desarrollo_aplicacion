/**
 * Nombre de la cookie que transporta el token de sesión.
 *
 * Vive en su propio módulo para que `proxy.ts` pueda importarlo sin arrastrar
 * `next/headers` (que solo se usa para leer/escribir la cookie).
 */
export const SESSION_COOKIE_NAME = "petcare_session";
