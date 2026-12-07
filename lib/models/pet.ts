import type { ObjectId } from "mongodb";

/** Especies permitidas para `pets.species` (ver `docs/database.md` §5.5). */
export const PET_SPECIES = ["dog", "cat", "other"] as const;

export type PetSpecies = (typeof PET_SPECIES)[number];

/** Sexos permitidos para `pets.gender` (ver `docs/database.md` §5.5). */
export const PET_GENDERS = ["male", "female"] as const;

export type PetGender = (typeof PET_GENDERS)[number];

/** Colección MongoDB de mascotas. */
export const PETS_COLLECTION = "pets";

/** Documento de la colección `pets`. */
export type PetDocument = {
  _id: ObjectId;
  /** Referencia a `users._id`: User 1 ──── N Pet. */
  ownerId: ObjectId;
  name: string;
  species: PetSpecies;
  breed?: string;
  birthDate?: Date;
  gender?: PetGender;
  weight?: number;
  photoUrl?: string;
  /** `false` indica una mascota eliminada/desactivada (soft delete, ver `docs/database.md` §5.7). */
  active: boolean;
  /** Fecha en que la mascota fue desactivada. Solo existe si `active` es `false`. */
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};
