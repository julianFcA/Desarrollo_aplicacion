import type { ObjectId } from "mongodb";

import { PROVIDERS_COLLECTION, type ProviderDocument } from "@/lib/models";

import { getDatabase } from "./database";
import { findActiveProviderIdsByServiceId } from "./provider-services";

async function getProvidersCollection() {
  const db = await getDatabase();
  return db.collection<ProviderDocument>(PROVIDERS_COLLECTION);
}

/**
 * Buscar un proveedor activo por su `_id`.
 *
 * El catálogo solo expone proveedores con `active: true`: un proveedor
 * desactivado es indistinguible de uno inexistente para los consumidores del
 * catálogo. Los proveedores son datos de seed (ver `docs/database.md` §7.5); no
 * existe create, update ni delete administrativo desde la aplicación.
 */
export async function findActiveProviderById(
  id: ObjectId
): Promise<ProviderDocument | null> {
  const providers = await getProvidersCollection();
  return providers.findOne({ _id: id, active: true });
}

/**
 * Listar los proveedores activos del catálogo.
 * Los proveedores son datos de seed: no se administran desde la aplicación.
 */
export async function findActiveProviders(): Promise<ProviderDocument[]> {
  const providers = await getProvidersCollection();
  return providers.find({ active: true }).toArray();
}

/**
 * Listar los proveedores activos que ofrecen un servicio activo.
 *
 * La relación N:N se resuelve con `providerServices` (ver `docs/database.md`
 * §9.1): `findActiveProviderIdsByServiceId` devuelve los `providerId` cuya
 * relación está activa y cuyo proveedor y servicio también están activos. El
 * documento completo se lee aquí desde `providers`, sin duplicar datos del
 * proveedor en la colección intermedia.
 */
export async function findActiveProvidersByServiceId(
  serviceId: ObjectId
): Promise<ProviderDocument[]> {
  const providerIds = await findActiveProviderIdsByServiceId(serviceId);
  if (providerIds.length === 0) {
    return [];
  }

  const providers = await getProvidersCollection();
  return providers.find({ _id: { $in: providerIds }, active: true }).toArray();
}
