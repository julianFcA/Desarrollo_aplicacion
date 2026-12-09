/**
 * Seed del catálogo maestro de PetCare: `Service`, `Provider` y
 * `ProviderService` (ver `docs/database.md` §3.2, §11 y §16).
 *
 * Los tres son datos maestros administrados exclusivamente por seed; no existe
 * CRUD administrativo desde la aplicación. `ServiceRequest` no forma parte del
 * seed porque es una entidad dinámica del flujo de solicitudes.
 *
 * Se ejecuta con `npm run seed` (`scripts/seed.mjs` arranca este archivo con el
 * alias `@/` y `getDatabase()` reutiliza la única conexión de
 * `lib/mongodb.ts`). No crea índices: los índices documentados en
 * `docs/database.md` §12 son una tarea aparte.
 *
 * Idempotente: se puede ejecutar varias veces sin duplicar registros. Las
 * claves naturales son `services.name` y `providers.name`, y la combinación
 * `providerId + serviceId` para las relaciones. Ningún registro se elimina:
 * los que dejan de formar parte del seed quedan intactos (no hay política de
 * desactivación automática).
 */
import { ObjectId } from "mongodb";

import {
  PROVIDERS_COLLECTION,
  PROVIDER_SERVICES_COLLECTION,
  SERVICES_COLLECTION,
  type ProviderDocument,
  type ProviderServiceDocument,
  type ServiceDocument,
} from "@/lib/models";
import { getDatabase } from "@/lib/repositories/database";
import { getMongoClient } from "@/lib/mongodb";

/**
 * Categorías del catálogo del frontend (`lib/services.ts`,
 * `SERVICE_CATEGORIES`). Se repiten aquí como unión de literales, y no se
 * importan desde `lib/services`, para que la herramienta de seed no dependa de
 * código de UI. Una categoría que no exista en el catálogo falla en `tsc`.
 */
type ServiceCategory =
  | "Veterinaria"
  | "Peluquería"
  | "Paseo"
  | "Entrenamiento"
  | "Cuidado Temporal";

/** Documento de seed de `services` (`_id`, `active` y fechas los pone el seed). */
type SeedService = Omit<
  ServiceDocument,
  "_id" | "active" | "createdAt" | "updatedAt" | "category"
> & { category: ServiceCategory };

/** Documento de seed de `providers` (`_id`, `active` y fechas los pone el seed). */
type SeedProvider = Omit<
  ProviderDocument,
  "_id" | "active" | "createdAt" | "updatedAt"
>;

/**
 * Catálogo maestro de servicios. Los nombres y categorías siguen el catálogo
 * del frontend (`data/services.json` / `lib/services.ts`): se reutiliza un
 * servicio por concepto y nunca se duplica un servicio por proveedor.
 */
const SERVICES_SEED: readonly SeedService[] = [
  {
    name: "Consulta veterinaria integral",
    description:
      "Revisión general, medicina preventiva y seguimiento del estado de salud de la mascota.",
    category: "Veterinaria",
    imageUrl: "/images/consulta.png",
    durationMinutes: 45,
    price: 50000,
  },
  {
    name: "Vacunación y prevención",
    description:
      "Esquema de vacunación completo con recordatorios de las siguientes dosis.",
    category: "Veterinaria",
    imageUrl: "/images/consulta.png",
    durationMinutes: 30,
    price: 65000,
  },
  {
    name: "Ecografía y diagnóstico",
    description:
      "Imagen diagnóstica para confirmar un diagnóstico y dar seguimiento al tratamiento.",
    category: "Veterinaria",
    imageUrl: "/images/consulta.png",
    durationMinutes: 40,
    price: 85000,
  },
  {
    name: "Desparasitación interna",
    description:
      "Control de parásitos internos con dosis ajustada al peso de la mascota.",
    category: "Veterinaria",
    imageUrl: "/images/consulta.png",
    durationMinutes: 20,
    price: 35000,
  },
  {
    name: "Baño y corte completo",
    description:
      "Baño, secado y corte adaptados a la raza y al tipo de pelaje.",
    category: "Peluquería",
    imageUrl: "/images/shower.png",
    durationMinutes: 90,
    price: 70000,
  },
  {
    name: "Baño medicado",
    description:
      "Baño con productos dermatológicos para pieles sensibles o con tratamiento.",
    category: "Peluquería",
    imageUrl: "/images/shower.png",
    durationMinutes: 60,
    price: 60000,
  },
  {
    name: "Spa completo para mascotas",
    description:
      "Baño, corte, deslanado y cuidado de patas y oídos en una sola sesión.",
    category: "Peluquería",
    imageUrl: "/images/shower.png",
    durationMinutes: 120,
    price: 120000,
  },
  {
    name: "Paseo diario de 60 minutos",
    description:
      "Paseo individual o en grupo pequeño, supervisado y con reporte del recorrido.",
    category: "Paseo",
    imageUrl: "/images/paseo.png",
    durationMinutes: 60,
    price: 25000,
  },
  {
    name: "Paseo corto de 30 minutos",
    description:
      "Salida breve para cubrir las necesidades diarias de la mascota.",
    category: "Paseo",
    imageUrl: "/images/paseo.png",
    durationMinutes: 30,
    price: 15000,
  },
  {
    name: "Adiestramiento canino básico",
    description:
      "Obediencia básica y manejo en casa con refuerzo positivo.",
    category: "Entrenamiento",
    imageUrl: "/images/service-1.png",
    durationMinutes: 60,
    price: 90000,
  },
  {
    name: "Educación positiva",
    description:
      "Sesiones para corregir conductas no deseadas con refuerzo positivo.",
    category: "Entrenamiento",
    imageUrl: "/images/service-1.png",
    durationMinutes: 45,
    price: 75000,
  },
  {
    name: "Guardería por día",
    description:
      "Estancia diurna con juego, descanso y alimentación supervisada.",
    category: "Cuidado Temporal",
    imageUrl: "/images/service-2.png",
    durationMinutes: 480,
    price: 55000,
  },
  {
    name: "Cuidado en casa del pet sitter",
    description:
      "Visitas en el domicilio del propietario para alimentar y acompañar a la mascota.",
    category: "Cuidado Temporal",
    imageUrl: "/images/service-3.png",
    durationMinutes: 60,
    price: 45000,
  },
];

/**
 * Proveedores iniciales. Se reutilizan los proveedores del catálogo del
 * frontend (`data/services.json`): nombre, ciudad, dirección, calificación y
 * número de reseñas salen de esos datos. `businessName` es el nombre
 * comercial (corto, coherente con `name`) que muestra la UI del catálogo de
 * ofertas. `phone` y `email` no existen en el catálogo actual, así que se
 * omiten en lugar de inventarlos.
 */
const PROVIDERS_SEED: readonly SeedProvider[] = [
  {
    name: "Clínica Veterinaria Oliva",
    businessName: "Clínica Oliva",
    description:
      "Atención cercana y medicina preventiva para perros y gatos, con seguimiento de cada tratamiento.",
    address: "Calle 85 #12-34",
    city: "Bogotá",
    imageUrl: "/images/provider.png",
    rating: 4.9,
    reviewCount: 128,
  },
  {
    name: "Centro Veterinario San Rafael",
    businessName: "San Rafael Veterinaria",
    description:
      "Consultas y vacunación con un equipo que acompaña a la mascota en cada etapa de su vida.",
    address: "Calle 30 #43-25",
    city: "Medellín",
    imageUrl: "/images/provider.png",
    rating: 4.7,
    reviewCount: 96,
  },
  {
    name: "Hospital Veterinario del Norte",
    businessName: "Hospital del Norte",
    description:
      "Diagnóstico por imagen y medicina preventiva para casos que necesitan seguimiento.",
    address: "Calle 116 #21-08",
    city: "Bogotá",
    imageUrl: "/images/provider.png",
    rating: 4.8,
    reviewCount: 210,
  },
  {
    name: "Happy Paws Grooming",
    businessName: "Happy Paws",
    description:
      "Peluquería con baño y corte adaptados a la raza, el pelaje y la piel de cada mascota.",
    address: "Calle 85 #12-34",
    city: "Bogotá",
    imageUrl: "/images/shower.png",
    rating: 4.8,
    reviewCount: 143,
  },
  {
    name: "Peluquería Patitas Felices",
    businessName: "Patitas Felices",
    description:
      "Estética canina y felina con productos suaves y trato tranquilo.",
    address: "Calle 9 #46-30",
    city: "Cali",
    imageUrl: "/images/shower.png",
    rating: 4.4,
    reviewCount: 67,
  },
  {
    name: "Paseo diario con Milo",
    businessName: "Paseos con Milo",
    description:
      "Paseos supervisados con reporte del recorrido y atención a las rutinas de la mascota.",
    address: "Calle 72 #10-34",
    city: "Bogotá",
    imageUrl: "/images/paseo.png",
    rating: 4.9,
    reviewCount: 156,
  },
  {
    name: "Adiestramiento Canino Pro",
    businessName: "Canino Pro",
    description:
      "Entrenamiento con refuerzo positivo para la convivencia diaria en casa.",
    address: "Calle 85 #12-34",
    city: "Bogotá",
    imageUrl: "/images/service-1.png",
    rating: 4.8,
    reviewCount: 92,
  },
  {
    name: "Guardería Huellitas",
    businessName: "Huellitas",
    description:
      "Guardería diurna con juego, descanso y alimentación en un espacio seguro.",
    address: "Carrera 7 #71-21",
    city: "Bogotá",
    imageUrl: "/images/service-2.png",
    rating: 4.8,
    reviewCount: 134,
  },
  {
    name: "Pet Sitter de Confianza",
    businessName: "Confianza Pet Sitting",
    description:
      "Cuidado en el domicilio del propietario para mantener las rutinas de la mascota.",
    address: "Carrera 43A #1-50",
    city: "Medellín",
    imageUrl: "/images/service-3.png",
    rating: 4.9,
    reviewCount: 187,
  },
];

/**
 * Relaciones iniciales del catálogo: “este proveedor ofrece este servicio”.
 * La misma instancia de `Service` aparece en varios proveedores y no se duplica
 * información del servicio dentro de `ProviderService`.
 */
const PROVIDER_SERVICES_SEED: readonly {
  provider: string;
  service: string;
}[] = [
  { provider: "Clínica Veterinaria Oliva", service: "Consulta veterinaria integral" },
  { provider: "Clínica Veterinaria Oliva", service: "Vacunación y prevención" },
  { provider: "Clínica Veterinaria Oliva", service: "Ecografía y diagnóstico" },
  { provider: "Clínica Veterinaria Oliva", service: "Desparasitación interna" },
  { provider: "Centro Veterinario San Rafael", service: "Consulta veterinaria integral" },
  { provider: "Centro Veterinario San Rafael", service: "Vacunación y prevención" },
  { provider: "Hospital Veterinario del Norte", service: "Consulta veterinaria integral" },
  { provider: "Hospital Veterinario del Norte", service: "Ecografía y diagnóstico" },
  { provider: "Hospital Veterinario del Norte", service: "Desparasitación interna" },
  { provider: "Happy Paws Grooming", service: "Baño y corte completo" },
  { provider: "Happy Paws Grooming", service: "Baño medicado" },
  { provider: "Peluquería Patitas Felices", service: "Baño y corte completo" },
  { provider: "Peluquería Patitas Felices", service: "Spa completo para mascotas" },
  { provider: "Paseo diario con Milo", service: "Paseo diario de 60 minutos" },
  { provider: "Paseo diario con Milo", service: "Paseo corto de 30 minutos" },
  { provider: "Adiestramiento Canino Pro", service: "Adiestramiento canino básico" },
  { provider: "Adiestramiento Canino Pro", service: "Educación positiva" },
  { provider: "Guardería Huellitas", service: "Guardería por día" },
  {
    provider: "Guardería Huellitas",
    service: "Cuidado en casa del pet sitter",
  },
  {
    provider: "Pet Sitter de Confianza",
    service: "Cuidado en casa del pet sitter",
  },
];

type SeedStats = {
  created: number;
  updated: number;
  unchanged: number;
};

/** Campos del seed que difieren del documento actual. */
function changedFields<T extends object>(
  current: T,
  desired: Partial<T>
): Partial<T> {
  const changes: Partial<T> = {};

  for (const key of Object.keys(desired) as (keyof T)[]) {
    const value = desired[key];
    if (value !== undefined && current[key] !== value) {
      changes[key] = value;
    }
  }

  return changes;
}

/** Crea o actualiza los servicios por su clave natural `name`. */
async function seedServices(
  now: Date
): Promise<{ ids: Map<string, ObjectId>; stats: SeedStats }> {
  const db = await getDatabase();
  const services = db.collection<ServiceDocument>(SERVICES_COLLECTION);
  const existing = await services
    .find({ name: { $in: SERVICES_SEED.map((service) => service.name) } })
    .toArray();
  const byName = new Map(existing.map((service) => [service.name, service]));

  const ids = new Map<string, ObjectId>();
  const stats: SeedStats = { created: 0, updated: 0, unchanged: 0 };

  for (const seed of SERVICES_SEED) {
    const current = byName.get(seed.name);

    if (!current) {
      const service: ServiceDocument = {
        ...seed,
        _id: new ObjectId(),
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      await services.insertOne(service);
      ids.set(seed.name, service._id);
      stats.created += 1;
      continue;
    }

    ids.set(seed.name, current._id);
    const changes = changedFields(current, { ...seed, active: true });

    if (Object.keys(changes).length === 0) {
      stats.unchanged += 1;
      continue;
    }

    await services.updateOne(
      { _id: current._id },
      { $set: { ...changes, updatedAt: now } }
    );
    stats.updated += 1;
  }

  return { ids, stats };
}

/** Crea o actualiza los proveedores por su clave natural `name`. */
async function seedProviders(
  now: Date
): Promise<{ ids: Map<string, ObjectId>; stats: SeedStats }> {
  const db = await getDatabase();
  const providers = db.collection<ProviderDocument>(PROVIDERS_COLLECTION);
  const existing = await providers
    .find({ name: { $in: PROVIDERS_SEED.map((provider) => provider.name) } })
    .toArray();
  const byName = new Map(existing.map((provider) => [provider.name, provider]));

  const ids = new Map<string, ObjectId>();
  const stats: SeedStats = { created: 0, updated: 0, unchanged: 0 };

  for (const seed of PROVIDERS_SEED) {
    const current = byName.get(seed.name);

    if (!current) {
      const provider: ProviderDocument = {
        ...seed,
        _id: new ObjectId(),
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      await providers.insertOne(provider);
      ids.set(seed.name, provider._id);
      stats.created += 1;
      continue;
    }

    ids.set(seed.name, current._id);
    const changes = changedFields(current, { ...seed, active: true });

    if (Object.keys(changes).length === 0) {
      stats.unchanged += 1;
      continue;
    }

    await providers.updateOne(
      { _id: current._id },
      { $set: { ...changes, updatedAt: now } }
    );
    stats.updated += 1;
  }

  return { ids, stats };
}

/** Clave de una relación dentro de una ejecución del seed. */
function relationKey(providerId: ObjectId, serviceId: ObjectId): string {
  return `${providerId.toHexString()}:${serviceId.toHexString()}`;
}

/**
 * Crea o actualiza las relaciones `providerServices` por la combinación única
 * `providerId + serviceId`. No escribe el índice único (ver “Índices” abajo),
 * así que el filtro de la consulta es la garantía de no duplicar.
 */
async function seedProviderServices(
  serviceIds: Map<string, ObjectId>,
  providerIds: Map<string, ObjectId>,
  now: Date
): Promise<SeedStats> {
  const db = await getDatabase();
  const providerServices =
    db.collection<ProviderServiceDocument>(PROVIDER_SERVICES_COLLECTION);

  const pairs = PROVIDER_SERVICES_SEED.map(({ provider, service }) => {
    const providerId = providerIds.get(provider);
    const serviceId = serviceIds.get(service);

    if (!providerId || !serviceId) {
      throw new Error(
        `Relación de seed sin referencia: ${provider} → ${service}`
      );
    }

    return { providerId, serviceId };
  });

  const existing = await providerServices
    .find({ providerId: { $in: [...new Set(pairs.map((pair) => pair.providerId))] } })
    .toArray();
  const byPair = new Map(
    existing.map((relation) => [
      relationKey(relation.providerId, relation.serviceId),
      relation,
    ])
  );

  const stats: SeedStats = { created: 0, updated: 0, unchanged: 0 };

  for (const { providerId, serviceId } of pairs) {
    const current = byPair.get(relationKey(providerId, serviceId));

    if (!current) {
      const relation: ProviderServiceDocument = {
        _id: new ObjectId(),
        providerId,
        serviceId,
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      await providerServices.insertOne(relation);
      stats.created += 1;
      continue;
    }

    if (current.active) {
      stats.unchanged += 1;
      continue;
    }

    await providerServices.updateOne(
      { _id: current._id },
      { $set: { active: true, updatedAt: now } }
    );
    stats.updated += 1;
  }

  return stats;
}

/** `3 creados, 0 actualizados, 1 sin cambios`. */
function formatStats({ created, updated, unchanged }: SeedStats): string {
  return `${created} creados, ${updated} actualizados, ${unchanged} sin cambios`;
}

async function main(): Promise<void> {
  const now = new Date();

  const services = await seedServices(now);
  const providers = await seedProviders(now);
  const providerServices = await seedProviderServices(
    services.ids,
    providers.ids,
    now
  );

  console.log("Seed del catálogo completado:");
  console.log(`  services: ${formatStats(services.stats)}`);
  console.log(`  providers: ${formatStats(providers.stats)}`);
  console.log(`  providerServices: ${formatStats(providerServices)}`);
}

async function run(): Promise<void> {
  let client: Awaited<ReturnType<typeof getMongoClient>> | undefined;

  try {
    client = await getMongoClient();
    await main();
  } catch (error) {
    console.error("El seed falló:", error);
    process.exitCode = 1;
  } finally {
    if (client) {
      try {
        await client.close();
      } catch (error) {
        console.error("No se pudo cerrar la conexión de MongoDB:", error);
        process.exitCode = 1;
      }
    }
  }
}

void run();
