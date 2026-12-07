import type { ObjectId } from "mongodb";

/** Colección MongoDB de servicios (datos predeterminados por seed). */
export const SERVICES_COLLECTION = "services";

/** Documento de la colección `services`. */
export type ServiceDocument = {
  _id: ObjectId;
  name: string;
  description: string;
  /** Categoría del servicio; `database.md` la define como texto libre. */
  category: string;
  imageUrl?: string;
  /** Duración estimada en minutos. */
  durationMinutes?: number;
  price?: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
};
