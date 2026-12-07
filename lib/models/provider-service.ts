import type { ObjectId } from "mongodb";

/** Colección MongoDB de relaciones entre proveedores y servicios. */
export const PROVIDER_SERVICES_COLLECTION = "providerServices";

/** Documento de la colección `providerServices`: relación N:N Provider ↔ Service. */
export type ProviderServiceDocument = {
  _id: ObjectId;
  /** Referencia a `providers._id`: Provider 1 ──── N ProviderService. */
  providerId: ObjectId;
  /** Referencia a `services._id`: Service 1 ──── N ProviderService. */
  serviceId: ObjectId;
  /** Una relación inactiva se conserva con `active: false`; no se elimina físicamente. */
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
};
