import type { ObjectId } from "mongodb";

import {
  PROVIDERS_COLLECTION,
  PROVIDER_SERVICES_COLLECTION,
  SERVICES_COLLECTION,
  type ProviderDocument,
  type ProviderServiceDocument,
  type ServiceDocument,
} from "@/lib/models";

import { getDatabase } from "./database";

/**
 * Oferta del catálogo: una relación `ProviderService` activa resuelta con el
 * documento completo de su `Service` y de su `Provider`, ambos activos.
 *
 * Es un modelo de lectura: las tres entidades siguen persistiéndose por
 * separado y ninguna información del proveedor se duplica dentro de `Service`
 * (ver `docs/database.md` §9.1).
 */
export interface ServiceOfferingDocument {
  relation: ProviderServiceDocument;
  service: ServiceDocument;
  provider: ProviderDocument;
}

/* Los `_id` se deduplican por su texto hexadecimal: `ObjectId` no es
   estable como clave de `Set` (compara por identidad). */
function uniqueObjectIds(ids: readonly ObjectId[]): ObjectId[] {
  const seen = new Set<string>();
  const unique: ObjectId[] = [];

  for (const id of ids) {
    const hex = id.toString();
    if (seen.has(hex)) continue;
    seen.add(hex);
    unique.push(id);
  }

  return unique;
}

/**
 * Listar las ofertas activas del catálogo: cada relación `providerServices`
 * con `active: true`, enriquecida con su servicio y su proveedor.
 *
 * El servicio y el proveedor se leen con `active: true`, así que una relación
 * huérfana (con servicio o proveedor inexistente o desactivado) queda fuera
 * del resultado en lugar de exponerse a medias. Los tres documentos se leen en
 * dos consultas (`$in` por lado) y el join se resuelve en memoria: el seed
 * mantiene un catálogo pequeño y no hay razón para un `$lookup` por relación.
 *
 * Los datos son de seed: no existe create, update ni delete de ofertas desde
 * la aplicación.
 */
export async function findActiveServiceOfferings(): Promise<ServiceOfferingDocument[]> {
  const db = await getDatabase();
  const relations = await db
    .collection<ProviderServiceDocument>(PROVIDER_SERVICES_COLLECTION)
    .find({ active: true })
    .toArray();

  if (relations.length === 0) return [];

  const [services, providers] = await Promise.all([
    db
      .collection<ServiceDocument>(SERVICES_COLLECTION)
      .find({
        _id: { $in: uniqueObjectIds(relations.map((relation) => relation.serviceId)) },
        active: true,
      })
      .toArray(),
    db
      .collection<ProviderDocument>(PROVIDERS_COLLECTION)
      .find({
        _id: { $in: uniqueObjectIds(relations.map((relation) => relation.providerId)) },
        active: true,
      })
      .toArray(),
  ]);

  const servicesById = new Map(services.map((service) => [service._id.toString(), service]));
  const providersById = new Map(
    providers.map((provider) => [provider._id.toString(), provider])
  );

  const offerings: ServiceOfferingDocument[] = [];

  for (const relation of relations) {
    const service = servicesById.get(relation.serviceId.toString());
    const provider = providersById.get(relation.providerId.toString());

    if (!service || !provider) continue;

    offerings.push({ relation, service, provider });
  }

  return offerings;
}
