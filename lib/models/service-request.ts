import type { ObjectId } from "mongodb";

/** Estados permitidos para `serviceRequests.status` (ver `docs/database.md` §8.5). */
export const SERVICE_REQUEST_STATUSES = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
] as const;

export type ServiceRequestStatus = (typeof SERVICE_REQUEST_STATUSES)[number];

/** Colección MongoDB de solicitudes de servicio. */
export const SERVICE_REQUESTS_COLLECTION = "serviceRequests";

/** Documento de la colección `serviceRequests`. */
export type ServiceRequestDocument = {
  _id: ObjectId;
  /** Referencia a `users._id`: User 1 ──── N ServiceRequest. */
  userId: ObjectId;
  /** Referencia a `pets._id`: Pet 1 ──── N ServiceRequest. */
  petId: ObjectId;
  /** Referencia a `services._id`: Service 1 ──── N ServiceRequest. */
  serviceId: ObjectId;
  /** Referencia a `providers._id`: Provider 1 ──── N ServiceRequest. */
  providerId: ObjectId;
  status: ServiceRequestStatus;
  /** Fecha y hora programada del servicio. */
  scheduledAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
};
