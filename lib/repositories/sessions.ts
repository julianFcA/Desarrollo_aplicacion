import { ObjectId } from "mongodb";

import { SESSIONS_COLLECTION, type SessionDocument } from "@/lib/models";

import { getDatabase } from "./database";

/**
 * Datos que aporta la capa de autenticación al crear una sesión.
 * `_id` y `createdAt` los administra esta capa de persistencia; `tokenHash`
 * debe ser el hash del token, nunca el token original.
 */
export type NewSession = Omit<SessionDocument, "_id" | "createdAt">;

async function getSessionsCollection() {
  const db = await getDatabase();
  return db.collection<SessionDocument>(SESSIONS_COLLECTION);
}

/** Crear una sesión. Solo se persiste el hash del token. */
export async function createSession(data: NewSession): Promise<SessionDocument> {
  const sessions = await getSessionsCollection();
  const session: SessionDocument = {
    ...data,
    _id: new ObjectId(),
    createdAt: new Date(),
  };

  await sessions.insertOne(session);
  return session;
}

/**
 * Buscar una sesión vigente por el hash de su token.
 *
 * El filtro incluye `expiresAt > ahora`: el TTL de MongoDB puede tardar en
 * borrar documentos vencidos, así que la expiración nunca se delega al TTL.
 */
export async function findSessionByTokenHash(
  tokenHash: string
): Promise<SessionDocument | null> {
  const sessions = await getSessionsCollection();
  return sessions.findOne({ tokenHash, expiresAt: { $gt: new Date() } });
}

/**
 * Eliminar una sesión por el hash de su token.
 * Devuelve `true` si existía una sesión y fue eliminada.
 */
export async function deleteSession(tokenHash: string): Promise<boolean> {
  const sessions = await getSessionsCollection();
  const result = await sessions.deleteOne({ tokenHash });
  return result.deletedCount > 0;
}

/**
 * Eliminar todas las sesiones de un usuario.
 *
 * Es una operación explícita (cerrar sesión en todos los dispositivos o
 * invalidar sesiones tras un cambio de contraseña), no un mecanismo de
 * expiración: las sesiones vencidas las limpia el índice TTL.
 * Devuelve el número de sesiones eliminadas.
 */
export async function deleteSessionsByUserId(userId: ObjectId): Promise<number> {
  const sessions = await getSessionsCollection();
  const result = await sessions.deleteMany({ userId });
  return result.deletedCount;
}
