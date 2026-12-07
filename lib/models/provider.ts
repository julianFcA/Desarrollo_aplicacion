import type { ObjectId } from "mongodb";

/** Colección MongoDB de proveedores (datos predeterminados por seed). */
export const PROVIDERS_COLLECTION = "providers";

/** Documento de la colección `providers`. */
export type ProviderDocument = {
  _id: ObjectId;
  name: string;
  businessName?: string;
  description: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  imageUrl?: string;
  rating?: number;
  reviewCount?: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
};
