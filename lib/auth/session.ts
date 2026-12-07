import type { ObjectId } from "mongodb";
import { cookies } from "next/headers";

import type { SessionDocument } from "@/lib/models";
import {
  createSession,
  deleteSession,
} from "@/lib/repositories/sessions";

import {
  clearSessionCookie,
  SESSION_COOKIE_NAME,
  sessionDurationSeconds,
  setSessionCookie,
} from "./cookies";
import { generateSessionToken, hashToken } from "./token";

export interface CreateUserSessionInput {
  userId: ObjectId;
  /** Extiende la duración de la cookie y de la sesión a 30 días. */
  remember?: boolean;
  /** Agente del cliente, para auditoría de la sesión. */
  userAgent?: string;
}

/**
 * Crear una sesión para un usuario.
 *
 * Genera el token, persiste únicamente su hash, fija la cookie HTTP-only y
 * devuelve el documento almacenado. El token original no sale de este módulo:
 * el único camino hacia el navegador es la cookie.
 */
export async function createUserSession({
  userId,
  remember = false,
  userAgent,
}: CreateUserSessionInput): Promise<SessionDocument> {
  const token = generateSessionToken();
  const expiresAt = new Date(
    Date.now() + sessionDurationSeconds(remember) * 1000
  );

  const session = await createSession({
    userId,
    tokenHash: hashToken(token),
    expiresAt,
    userAgent,
  });

  await setSessionCookie(token, remember);

  return session;
}

/** Obtener el token de sesión de la cookie actual, o `null`. */
export async function getSessionToken(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;

  return token ? token : null;
}

/**
 * Destruir la sesión actual.
 *
 * Elimina de MongoDB la sesión correspondiente al token de la cookie y borra
 * la cookie en cualquier caso, para que un token inválido o ya caducado no
 * quede en el navegador. Devuelve `true` si se eliminó una sesión existente.
 */
export async function destroyCurrentSession(): Promise<boolean> {
  const token = await getSessionToken();

  try {
    if (!token) return false;

    return await deleteSession(hashToken(token));
  } finally {
    await clearSessionCookie();
  }
}
