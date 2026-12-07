import type { ObjectId } from "mongodb";

import { SERVICES_COLLECTION, type ServiceDocument } from "@/lib/models";

import { getDatabase } from "./database";
import { findActiveServiceIdsByProviderId } from "./provider-services";

async function getServicesCollection() {
  const db = await getDatabase();
  return db.collection<ServiceDocument>(SERVICES_COLLECTION);
}

/**
 * Buscar un servicio activo por su `_id`.
 *
 * `Service` es el catálogo maestro (ver `docs/database.md` §6): solo se expone
 * con `active: true`. Los servicios son datos de seed; no existe create, update
 * ni delete administrativo desde la aplicación.
 */
export async function findActiveServiceById(
  id: ObjectId
): Promise<ServiceDocument | null> {
  const services = await getServicesCollection();
  return services.findOne({ _id: id, active: true });
}

/**
 * Listar los servicios activos del catálogo maestro.
 * Los servicios son datos de seed: no se administran desde la aplicación.
 */
export async function findActiveServices(): Promise<ServiceDocument[]> {
  const services = await getServicesCollection();
  return services.find({ active: true }).toArray();
}

/**
 * Listar los servicios activos ofrecidos por un proveedor activo.
 *
 * La relación N:N se resuelve con `providerServices` (ver `docs/database.md`
 * §9.1): `findActiveServiceIdsByProviderId` devuelve los `serviceId` cuya
 * relación está activa y cuyo proveedor y servicio también están activos. El
 * documento completo se lee aquí desde `services`; la misma instancia de
 * `Service` puede ser ofrecida por varios proveedores y no se duplica por
 * proveedor.
 */
export async function findActiveServicesByProviderId(
  providerId: ObjectId
): Promise<ServiceDocument[]> {
  const serviceIds = await findActiveServiceIdsByProviderId(providerId);
  if (serviceIds.length === 0) {
    return [];
  }

  const services = await getServicesCollection();
  return services.find({ _id: { $in: serviceIds }, active: true }).toArray();
}
