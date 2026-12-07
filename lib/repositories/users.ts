import { ObjectId } from "mongodb";

import { USERS_COLLECTION, type UserDocument } from "@/lib/models";

import { getDatabase } from "./database";

/**
 * Datos que aporta la capa de API al registrar un usuario.
 * `_id`, `createdAt` y `updatedAt` los administra esta capa de persistencia.
 */
export type NewUser = Omit<UserDocument, "_id" | "createdAt" | "updatedAt">;

async function getUsersCollection() {
  const db = await getDatabase();
  return db.collection<UserDocument>(USERS_COLLECTION);
}

/** Buscar un usuario por su `_id`. */
export async function findUserById(id: ObjectId): Promise<UserDocument | null> {
  const users = await getUsersCollection();
  return users.findOne({ _id: id });
}

/**
 * Buscar un usuario por email.
 *
 * La coincidencia es exacta: `docs/database.md` §12 define `email` como único y
 * no especifica normalización; cualquier canonización del valor corresponde a
 * la validación de la API para que lectura y escritura coincidan.
 */
export async function findUserByEmail(email: string): Promise<UserDocument | null> {
  const users = await getUsersCollection();
  return users.findOne({ email });
}

/** Crear un usuario. La unicidad de `email` la respalda el índice de `database.md` §12. */
export async function createUser(data: NewUser): Promise<UserDocument> {
  const users = await getUsersCollection();
  const now = new Date();
  const user: UserDocument = {
    ...data,
    _id: new ObjectId(),
    createdAt: now,
    updatedAt: now,
  };

  await users.insertOne(user);
  return user;
}
