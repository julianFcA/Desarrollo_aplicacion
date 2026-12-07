import {
  MongoServerError,
  type Collection,
  type CreateIndexesOptions,
  type Document,
  type IndexDescription,
  type ObjectId,
} from "mongodb";

import {
  PETS_COLLECTION,
  PROVIDER_SERVICES_COLLECTION,
  SERVICE_REQUESTS_COLLECTION,
  SESSIONS_COLLECTION,
  USERS_COLLECTION,
  type ProviderServiceDocument,
} from "@/lib/models";

import { getDatabase } from "./database";

/** Conflicto detectado antes de crear el índice único. */
export type ProviderServiceDuplicate = {
  providerId: ObjectId;
  serviceId: ObjectId;
  count: number;
};

/**
 * Inicializa los índices documentados de `providerServices`
 * (`docs/database.md` §12):
 *
 * - `{ providerId: 1, serviceId: 1 }` con `unique: true`: impide más de una
 *   relación (activa o inactiva) para el mismo proveedor y servicio.
 * - `{ serviceId: 1 }`: consultas que parten de un servicio para encontrar sus
 *   proveedores. Las consultas por proveedor usan el prefijo del índice
 *   compuesto.
 *
 * Antes de crear el índice único comprueba que no existan duplicados por
 * `providerId + serviceId`. Si los hay NO se eliminan ni se corrige nada: lanza
 * un error con el conflicto exacto para resolverlo manualmente.
 *
 * Es idempotente: `createIndex` con la misma clave y opciones no hace nada si
 * el índice ya existe. Reutiliza `getDatabase()` (una sola conexión); el seed de
 * datos no crea índices.
 */
export async function ensureProviderServiceIndexes(): Promise<void> {
  const db = await getDatabase();
  const providerServices =
    db.collection<ProviderServiceDocument>(PROVIDER_SERVICES_COLLECTION);

  const duplicates = await providerServices
    .aggregate<{
      _id: { providerId: ObjectId; serviceId: ObjectId };
      count: number;
    }>([
      {
        $group: {
          _id: { providerId: "$providerId", serviceId: "$serviceId" },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gt: 1 } } },
      { $sort: { count: -1 } },
    ])
    .toArray();

  if (duplicates.length > 0) {
    const conflicts = duplicates
      .map(
        ({ _id, count }) =>
          `providerId=${_id.providerId.toHexString()} serviceId=${_id.serviceId.toHexString()} (${count} documentos)`
      )
      .join("\n");

    throw new Error(
      `No se creó el índice único de \`${PROVIDER_SERVICES_COLLECTION}\`: existen ${duplicates.length} duplicado(s) por providerId + serviceId. No se modificó ningún documento; resuélvelos antes de reintentar:\n${conflicts}`
    );
  }

  await providerServices.createIndex(
    { providerId: 1, serviceId: 1 },
    { unique: true }
  );
  await providerServices.createIndex({ serviceId: 1 });
}

/* — Índices documentados del resto de colecciones (docs/database.md §12) ——— */

/**
 * Clave de un índice documentado, en el mismo formato que `createIndex`.
 * El orden de las claves importa: define el índice compuesto.
 */
type DocumentedIndexKey = Record<string, 1 | -1>;

/**
 * Índice que este módulo asegura. `name` es determinista y coincide con el
 * nombre por defecto de MongoDB, igual que los índices ya creados de
 * `providerServices` (que no se recrean ni se renombran desde aquí).
 */
interface DocumentedIndexDefinition {
  collection: string;
  name: string;
  key: DocumentedIndexKey;
  unique?: boolean;
  /** `0` en `expiresAt` crea un índice TTL (limpieza automática). */
  expireAfterSeconds?: number;
}

/**
 * Índices de `docs/database.md` §12 que no pertenecen a `providerServices`.
 * La lista es cerrada a propósito: no se añaden índices fuera de la
 * documentación.
 */
const DOCUMENTED_INDEXES: readonly DocumentedIndexDefinition[] = [
  {
    collection: USERS_COLLECTION,
    name: "email_1",
    key: { email: 1 },
    unique: true,
  },
  {
    collection: PETS_COLLECTION,
    name: "ownerId_1",
    key: { ownerId: 1 },
  },
  {
    collection: SERVICE_REQUESTS_COLLECTION,
    name: "userId_1_petId_1_status_1",
    key: { userId: 1, petId: 1, status: 1 },
  },
  {
    collection: SESSIONS_COLLECTION,
    name: "tokenHash_1",
    key: { tokenHash: 1 },
    unique: true,
  },
  {
    collection: SESSIONS_COLLECTION,
    name: "expiresAt_1",
    key: { expiresAt: 1 },
    expireAfterSeconds: 0,
  },
  {
    collection: SESSIONS_COLLECTION,
    name: "userId_1",
    key: { userId: 1 },
  },
];

/** Resumen legible de un índice documentado. */
export type DocumentedIndexSummary = {
  collection: string;
  /** Nombre real del índice en MongoDB. */
  name: string;
  /** Clave en texto (`"ownerId: 1"`). */
  keys: string;
  unique: boolean;
  ttl: boolean;
};

/** Valor duplicado que impide crear un índice único. */
export type IndexDuplicateConflict = {
  collection: string;
  indexName: string;
  keys: string;
  /** Valores del campo duplicado (`email=persona@ejemplo.com`). */
  value: string;
  count: number;
};

/** Índice que no se pudo crear y el motivo. */
export type SkippedDocumentedIndex = {
  index: DocumentedIndexSummary;
  reason: string;
};

/** Resultado de `ensureDocumentedIndexes()`. */
export type DocumentedIndexesReport = {
  created: DocumentedIndexSummary[];
  existing: DocumentedIndexSummary[];
  skipped: SkippedDocumentedIndex[];
  conflicts: IndexDuplicateConflict[];
};

type DuplicateValueGroup = {
  value: Record<string, unknown>;
  count: number;
};

/** `{ userId: 1, petId: 1 }` → `"userId: 1, petId: 1"`. */
function describeKeys(key: DocumentedIndexKey): string {
  return Object.entries(key)
    .map(([field, direction]) => `${field}: ${direction}`)
    .join(", ");
}

function toSummary(
  definition: DocumentedIndexDefinition,
  name: string = definition.name
): DocumentedIndexSummary {
  return {
    collection: definition.collection,
    name,
    keys: describeKeys(definition.key),
    unique: definition.unique === true,
    ttl: definition.expireAfterSeconds !== undefined,
  };
}

/**
 * Comparar la clave real de un índice con la documentada.
 * El orden de los campos se respeta: `{ userId, petId }` no equivale a
 * `{ petId, userId }` como índice compuesto.
 */
function indexKeyMatches(
  indexKey: Record<string, unknown>,
  expected: DocumentedIndexKey
): boolean {
  const actualEntries = Object.entries(indexKey);
  const expectedEntries = Object.entries(expected);

  if (actualEntries.length !== expectedEntries.length) return false;

  return expectedEntries.every(([field, direction], position) => {
    const entry = actualEntries[position];

    return entry !== undefined && entry[0] === field && entry[1] === direction;
  });
}

/**
 * Comparar las opciones que afectan al comportamiento del índice: `unique` y
 * TTL. Un índice con la misma clave pero otras opciones no se recreate: se
 * informa y se deja como está.
 */
function indexOptionsMatch(
  index: IndexDescription,
  definition: DocumentedIndexDefinition
): boolean {
  if (Boolean(index.unique) !== (definition.unique === true)) return false;

  return index.expireAfterSeconds === definition.expireAfterSeconds;
}

/**
 * Listar los índices de una colección tratando como vacía una colección que
 * todavía no existe (`NamespaceNotFound`), para que el script sea idempotente
 * también en una base nueva.
 */
async function listIndexes(
  collection: Collection<Document>
): Promise<IndexDescription[]> {
  try {
    return await collection.indexes();
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 26) return [];

    throw error;
  }
}

/** Valores repetidos de una clave, con el número de documentos de cada uno. */
async function findDuplicateValueGroups(
  collectionName: string,
  key: DocumentedIndexKey
): Promise<DuplicateValueGroup[]> {
  const db = await getDatabase();
  const groupId = Object.fromEntries(
    Object.keys(key).map((field) => [field, `$${field}`])
  );

  const groups = await db
    .collection(collectionName)
    .aggregate<{ _id: Record<string, unknown>; count: number }>([
      { $group: { _id: groupId, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
      { $sort: { count: -1 } },
    ])
    .toArray();

  return groups.map(({ _id, count }) => ({ value: _id, count }));
}

/** `{ email: "a@b.c" }` → `"email=a@b.c"`. */
function describeValue(value: Record<string, unknown>): string {
  return Object.entries(value)
    .map(([field, fieldValue]) => `${field}=${String(fieldValue)}`)
    .join(", ");
}

/**
 * Asegurar los índices documentados de `users`, `pets`, `serviceRequests` y
 * `sessions` (`docs/database.md` §12).
 *
 * Antes de crear un índice único se comprueban duplicados: si existen, NO se
 * modifica ningún documento, el índice afectado se omite y el conflicto se
 * devuelve en `conflicts`. El resto de índices continúa creándose, de modo que
 * un problema en una colección no bloquea las demás.
 *
 * Si ya existe un índice con la misma clave y opciones no se duplica. Si
 * existe con la misma clave pero otras opciones (por ejemplo, un índice de
 * `email` no único), no se crea otro: se informa en `skipped` para resolverlo
 * manualmente.
 *
 * Es idempotente y no forma parte del arranque de Next.js: solo lo invoca
 * `scripts/indexes.ts`.
 */
export async function ensureDocumentedIndexes(): Promise<DocumentedIndexesReport> {
  const db = await getDatabase();
  const report: DocumentedIndexesReport = {
    created: [],
    existing: [],
    skipped: [],
    conflicts: [],
  };

  for (const definition of DOCUMENTED_INDEXES) {
    const collection = db.collection<Document>(definition.collection);
    const indexes = await listIndexes(collection);
    const equivalent = indexes.find((index) =>
      indexKeyMatches(index.key as Record<string, unknown>, definition.key)
    );

    if (equivalent) {
      if (indexOptionsMatch(equivalent, definition)) {
        report.existing.push(toSummary(definition, equivalent.name));
      } else {
        report.skipped.push({
          index: toSummary(definition),
          reason: `Ya existe un índice con la misma clave (${equivalent.name}) y opciones distintas; no se crea un duplicado.`,
        });
      }

      continue;
    }

    if (definition.unique === true) {
      const duplicates = await findDuplicateValueGroups(
        definition.collection,
        definition.key
      );

      if (duplicates.length > 0) {
        report.conflicts.push(
          ...duplicates.map(({ value, count }) => ({
            collection: definition.collection,
            indexName: definition.name,
            keys: describeKeys(definition.key),
            value: describeValue(value),
            count,
          }))
        );
        report.skipped.push({
          index: toSummary(definition),
          reason: `Existen ${duplicates.length} valor(es) duplicado(s): no se creó el índice único.`,
        });

        continue;
      }
    }

    const options: CreateIndexesOptions = { name: definition.name };

    if (definition.unique === true) options.unique = true;
    if (definition.expireAfterSeconds !== undefined) {
      options.expireAfterSeconds = definition.expireAfterSeconds;
    }

    await collection.createIndex(definition.key, options);
    report.created.push(toSummary(definition));
  }

  return report;
}
