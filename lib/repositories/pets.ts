import { ObjectId } from "mongodb";

import { PETS_COLLECTION, type PetDocument } from "@/lib/models";

import { getDatabase } from "./database";

/**
 * Datos que aporta la capa de API al registrar una mascota.
 * `_id`, `active`, `deletedAt`, `createdAt` y `updatedAt` los administra esta
 * capa de persistencia: toda mascota nueva nace activa y sin `deletedAt`.
 */
export type NewPet = Omit<
  PetDocument,
  "_id" | "active" | "deletedAt" | "createdAt" | "updatedAt"
>;

/**
 * Campos de una mascota que la aplicación puede actualizar.
 * `ownerId` queda fuera a propósito: la mascota no cambia de propietario.
 */
export type PetUpdate = Partial<
  Pick<
    PetDocument,
    "name" | "species" | "breed" | "birthDate" | "gender" | "weight" | "photoUrl"
  >
>;

/** Descarta los campos sin valor para que `$set` no los escriba como `null`. */
function definedFields<T extends object>(fields: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== undefined)
  ) as Partial<T>;
}

async function getPetsCollection() {
  const db = await getDatabase();
  return db.collection<PetDocument>(PETS_COLLECTION);
}

/**
 * Buscar una mascota activa de un propietario.
 *
 * El filtro incluye `ownerId` además de `_id` y `active`, así que una mascota
 * de otro usuario es indistinguible de una inexistente: el llamador recibe
 * `null` y responde 404 sin revelar recursos ajenos.
 *
 * Una mascota con `active: false` es historial (ver `docs/database.md` §5.7): no
 * participa en las operaciones normales de la aplicación. El filtro va en la
 * consulta para que ningún llamador pueda operar sobre una mascota desactivada
 * por olvidar comprobarlo. El acceso al historial, si se necesita, debe ser una
 * función explícita y separada.
 *
 * `ownerId` siempre proviene de la sesión (`requireUser()`), nunca del cliente.
 */
export async function findPetByIdForOwner(
  ownerId: ObjectId,
  id: ObjectId
): Promise<PetDocument | null> {
  const pets = await getPetsCollection();
  return pets.findOne({ _id: id, ownerId, active: true });
}

/**
 * Listar las mascotas activas de un propietario (`pets.ownerId → users._id`).
 * Las mascotas desactivadas no aparecen en el listado normal.
 */
export async function findPetsByOwnerId(ownerId: ObjectId): Promise<PetDocument[]> {
  const pets = await getPetsCollection();
  return pets.find({ ownerId, active: true }).toArray();
}

/** Crear una mascota asociada a un propietario existente. */
export async function createPet(data: NewPet): Promise<PetDocument> {
  const pets = await getPetsCollection();
  const now = new Date();
  const pet: PetDocument = {
    ...data,
    _id: new ObjectId(),
    active: true,
    createdAt: now,
    updatedAt: now,
  };

  await pets.insertOne(pet);
  return pet;
}

/**
 * Actualizar los campos indicados de una mascota activa del propietario.
 * Devuelve el documento resultante o `null` si el `_id` no existe, la mascota
 * está desactivada o pertenece a otro usuario.
 *
 * `PetUpdate` no incluye `ownerId`, `active` ni `deletedAt`, así que esta
 * operación no puede transferir la mascota ni reactivarla ni alterar su fecha
 * de eliminación. `ownerId` proviene de la sesión, nunca del cliente.
 */
export async function updatePetForOwner(
  ownerId: ObjectId,
  id: ObjectId,
  updates: PetUpdate
): Promise<PetDocument | null> {
  const pets = await getPetsCollection();

  return pets.findOneAndUpdate(
    { _id: id, ownerId, active: true },
    { $set: { ...definedFields(updates), updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

/**
 * Eliminar una mascota propia desde el punto de vista de la aplicación (soft
 * delete).
 *
 * El documento permanece en MongoDB porque `ServiceRequest.petId → Pet._id`
 * mantiene el historial de solicitudes. Solo se marca `active: false` y se
 * registra la fecha en `deletedAt`.
 *
 * Devuelve `true` si la mascota estaba activa y quedó desactivada, o `false` si
 * el `_id` no existe, ya estaba desactivada o pertenece a otro usuario. El
 * filtro incluye `ownerId` para que un usuario no pueda desactivar mascotas
 * ajenas. `ownerId` proviene de la sesión, nunca del cliente.
 */
export async function deletePetForOwner(
  ownerId: ObjectId,
  id: ObjectId
): Promise<boolean> {
  const pets = await getPetsCollection();
  const now = new Date();

  const pet = await pets.findOneAndUpdate(
    { _id: id, ownerId, active: true },
    { $set: { active: false, deletedAt: now, updatedAt: now } },
    { returnDocument: "after" }
  );

  return pet !== null;
}
