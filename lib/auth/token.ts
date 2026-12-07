import { createHash, randomBytes } from "node:crypto";

/** Entropía del token de sesión, en bytes. */
export const SESSION_TOKEN_BYTES = 32;

/**
 * Generar un token de sesión opaco.
 * Se envía al navegador en una cookie; no contiene información del usuario.
 */
export function generateSessionToken(): string {
  return randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
}

/**
 * Hash SHA-256 (hex) del token.
 * Es el único valor que se almacena en MongoDB: el token original nunca se
 * persiste, de modo que una filtración de la base no permite reutilizarlo.
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
