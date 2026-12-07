import type { ObjectId } from "mongodb";

import {
  PROVIDER_SERVICES_COLLECTION,
  PROVIDERS_COLLECTION,
  SERVICES_COLLECTION,
  type ProviderDocument,
  type ProviderServiceDocument,
  type ServiceDocument,
} from "@/lib/models";

import { getDatabase } from "./database";

async function getProviderServicesCollection() {
  const db = await getDatabase();
  return db.collection<ProviderServiceDocument>(PROVIDER_SERVICES_COLLECTION);
}

/**
 * Listar las relaciones activas de un proveedor
 * (`Provider 1:N ProviderService`).
 *
 * Cada documento relaciona un proveedor con un servicio del catálogo maestro.
 * Las relaciones son datos de seed: no existe create, update ni delete desde la
 * aplicación. Una relación inactiva se conserva con `active: false` y nunca se
 * expone aquí.
 */
export async function findActiveProviderServicesByProviderId(
  providerId: ObjectId
): Promise<ProviderServiceDocument[]> {
  const providerServices = await getProviderServicesCollection();
  return providerServices.find({ providerId, active: true }).toArray();
}

/**
 * Listar las relaciones activas de un servicio
 * (`Service 1:N ProviderService`).
 */
export async function findActiveProviderServicesByServiceId(
  serviceId: ObjectId
): Promise<ProviderServiceDocument[]> {
  const providerServices = await getProviderServicesCollection();
  return providerServices.find({ serviceId, active: true }).toArray();
}

/**
 * Verificar si un proveedor ofrece un servicio del catálogo.
 *
 * Una relación solo es válida si `providerServices.active`, `Provider.active` y
 * `Service.active` son `true`. Los tres documentos se comprueban en paralelo;
 * cualquiera ausente o desactivado invalida la relación.
 *
 * Se usará posteriormente para validar la combinación `providerId + serviceId`
 * de `ServiceRequest` (ver `docs/database.md` §9.1 y §16.6).
 */
export async function providerOffersService(
  providerId: ObjectId,
  serviceId: ObjectId
): Promise<boolean> {
  const db = await getDatabase();
  const providerServices = await getProviderServicesCollection();

  const [provider, service, relation] = await Promise.all([
    db
      .collection<ProviderDocument>(PROVIDERS_COLLECTION)
      .findOne({ _id: providerId, active: true }, { projection: { _id: 1 } }),
    db
      .collection<ServiceDocument>(SERVICES_COLLECTION)
      .findOne({ _id: serviceId, active: true }, { projection: { _id: 1 } }),
    providerServices.findOne(
      { providerId, serviceId, active: true },
      { projection: { _id: 1 } }
    ),
  ]);

  return provider !== null && service !== null && relation !== null;
}

/**
 * Listar los IDs de los proveedores activos que ofrecen un servicio activo.
 *
 * Solo se resuelven IDs para no duplicar aquí la lectura del documento del
 * proveedor: `lib/repositories/providers.ts` completa esos IDs con
 * `findActiveProvidersByServiceId`. La consulta exige el servicio activo y
 * busca, por cada relación activa, un proveedor activo (`$lookup` con
 * `pipeline`, así el filtro no depende de toda la colección `providers`).
 */
export async function findActiveProviderIdsByServiceId(
  serviceId: ObjectId
): Promise<ObjectId[]> {
  const db = await getDatabase();
  const service = await db
    .collection<ServiceDocument>(SERVICES_COLLECTION)
    .findOne({ _id: serviceId, active: true }, { projection: { _id: 1 } });

  if (!service) {
    return [];
  }

  const providerIds = await db
    .collection<ProviderServiceDocument>(PROVIDER_SERVICES_COLLECTION)
    .aggregate<{ providerId: ObjectId }>([
      { $match: { serviceId, active: true } },
      { $group: { _id: "$providerId" } },
      {
        $lookup: {
          from: PROVIDERS_COLLECTION,
          localField: "_id",
          foreignField: "_id",
          as: "provider",
          pipeline: [{ $match: { active: true } }, { $project: { _id: 1 } }],
        },
      },
      { $match: { "provider.0": { $exists: true } } },
      { $project: { _id: 0, providerId: "$_id" } },
    ])
    .toArray();

  return providerIds.map(({ providerId }) => providerId);
}

/**
 * Listar los IDs de los servicios activos ofrecidos por un proveedor activo.
 *
 * Solo se resuelven IDs; `lib/repositories/services.ts` completa esos IDs con
 * `findActiveServicesByProviderId`. La consulta exige el proveedor activo y
 * busca, por cada relación activa, un servicio activo (el catálogo maestro es
 * compartido: la misma instancia de `Service` puede venir de varios
 * proveedores).
 */
export async function findActiveServiceIdsByProviderId(
  providerId: ObjectId
): Promise<ObjectId[]> {
  const db = await getDatabase();
  const provider = await db
    .collection<ProviderDocument>(PROVIDERS_COLLECTION)
    .findOne({ _id: providerId, active: true }, { projection: { _id: 1 } });

  if (!provider) {
    return [];
  }

  const serviceIds = await db
    .collection<ProviderServiceDocument>(PROVIDER_SERVICES_COLLECTION)
    .aggregate<{ serviceId: ObjectId }>([
      { $match: { providerId, active: true } },
      { $group: { _id: "$serviceId" } },
      {
        $lookup: {
          from: SERVICES_COLLECTION,
          localField: "_id",
          foreignField: "_id",
          as: "service",
          pipeline: [{ $match: { active: true } }, { $project: { _id: 1 } }],
        },
      },
      { $match: { "service.0": { $exists: true } } },
      { $project: { _id: 0, serviceId: "$_id" } },
    ])
    .toArray();

  return serviceIds.map(({ serviceId }) => serviceId);
}
