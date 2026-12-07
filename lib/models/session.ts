import type { ObjectId } from "mongodb";

/** Colección MongoDB de sesiones de autenticación. */
export const SESSIONS_COLLECTION = "sessions";

/**
 * Documento de la colección `sessions`.
 *
 * El token que viaja al navegador nunca se almacena aquí: solo su hash
 * SHA-256 (`tokenHash`). La aplicación comprueba `expiresAt` en cada lectura;
 * el índice TTL de MongoDB es únicamente limpieza automática (ver
 * `docs/database.md` §12).
 */
export type SessionDocument = {
  _id: ObjectId;
  /** Referencia a `users._id`: User 1 ──── N Session. */
  userId: ObjectId;
  /** SHA-256 (hex) del token de sesión; nunca el token original. */
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
  /** Agente del cliente que abrió la sesión (opcional, para auditoría). */
  userAgent?: string;
};
