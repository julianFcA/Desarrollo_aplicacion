import { compare, hash } from "bcryptjs";

/**
 * Coste de bcrypt usado en todo el proyecto.
 * Un valor mayor encarece el hash y, con él, los ataques por fuerza bruta.
 */
export const PASSWORD_HASH_COST = 12;

/**
 * Generar el hash de una contraseña.
 * Es el único punto de la aplicación que conoce el algoritmo de hash.
 */
export async function hashPassword(password: string): Promise<string> {
  return hash(password, PASSWORD_HASH_COST);
}

/** Comprobar una contraseña contra su hash almacenado. */
export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return compare(password, passwordHash);
}
