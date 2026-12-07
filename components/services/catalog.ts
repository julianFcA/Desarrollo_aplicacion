/**
 * Lógica del catálogo real de `/services` sobre el DTO de
 * `GET /api/service-offerings` (`ServiceOffering` de `lib/service-requests-api.ts`).
 *
 * El catálogo lista **ofertas**: relaciones `ProviderService` activas
 * enriquecidas con su `Service` y su `Provider`. Por eso cada entry del
 * catálogo tiene su propio proveedor (con ciudad, calificación y reseñas) y
 * los filtros leen el lado que corresponde: lo del servicio del `service` y
 * lo del proveedor del `provider`.
 */
import type {
  ServiceOffering,
  ServiceOfferingProvider,
} from "@/lib/service-requests-api";

/** Valor de la categoría que muestra todo el catálogo (tabs y sidebar). */
export const ALL_CATEGORIES = "all";

/** Resultados por página del grid de ofertas. */
export const CATALOG_PAGE_SIZE = 6;

/** Estado de los filtros del catálogo (estado local de `/services`). */
export interface CatalogFilterState {
  /** `ALL_CATEGORIES` o la categoría seleccionada. */
  category: string;
  /** Valores tal como se escriben en los campos (vacío = sin límite). */
  priceMin: string;
  priceMax: string;
}

/** Estado inicial de los filtros (también lo restaura "Limpiar filtros"). */
export const INITIAL_CATALOG_FILTERS: CatalogFilterState = {
  category: ALL_CATEGORIES,
  priceMin: "",
  priceMax: "",
};

export type CatalogSort =
  | "recommended"
  | "price-asc"
  | "price-desc"
  | "rating-desc";

/** Opciones del selector "Ordenar por" (criterios con datos reales en la oferta). */
export const CATALOG_SORT_OPTIONS = [
  { label: "Recomendados", value: "recommended" },
  { label: "Precio: menor a mayor", value: "price-asc" },
  { label: "Precio: mayor a menor", value: "price-desc" },
  { label: "Mejor calificación", value: "rating-desc" },
] as const;

/** Parámetros ya normalizados que consume `filterServiceOfferings`. */
export interface CatalogFilterInput {
  query: string;
  category: string;
  priceMin: number | null;
  priceMax: number | null;
}

/** Conteo por categoría (faceta del sidebar). */
export interface CatalogCategoryCount {
  category: string;
  count: number;
}

/**
 * Orden de referencia de las categorías del catálogo maestro
 * (`scripts/seed.ts`). Una categoría fuera de esta lista se muestra después,
 * ordenada alfabéticamente: el DTO la define como texto libre
 * (`docs/database.md` §6).
 */
const CATEGORY_ORDER: readonly string[] = [
  "Veterinaria",
  "Peluquería",
  "Paseo",
  "Entrenamiento",
  "Cuidado Temporal",
];

/** Normaliza texto para búsquedas sin distinguir mayúsculas ni tildes. */
function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Nombre visible del proveedor de la oferta (comercial si existe). */
export function offeringProviderName(
  provider: ServiceOfferingProvider
): string {
  return provider.businessName ?? provider.name;
}

/** Categorías presentes en el catálogo, en el orden de referencia. */
export function catalogCategories(
  offerings: readonly ServiceOffering[]
): string[] {
  const present = new Set(
    offerings.map((offering) => offering.service.category)
  );
  const known = CATEGORY_ORDER.filter((category) => present.has(category));
  const rest = [...present]
    .filter((category) => !CATEGORY_ORDER.includes(category))
    .sort((a, b) => a.localeCompare(b, "es"));

  return [...known, ...rest];
}

/**
 * Aplica búsqueda + categoría + rango de precio (todas las condiciones se
 * cumplen a la vez). La búsqueda compara el nombre del servicio y el del
 * proveedor de la oferta, como anuncia el propio Navbar ("servicios o
 * proveedores"). Una oferta sin `price` queda fuera cuando hay un límite de
 * precio activo: no se puede comparar lo que el catálogo no declara.
 */
export function filterServiceOfferings(
  list: readonly ServiceOffering[],
  input: CatalogFilterInput
): ServiceOffering[] {
  const term = normalize(input.query);

  return list.filter((offering) => {
    if (term) {
      const haystack = normalize(
        [offering.service.name, offeringProviderName(offering.provider)].join(
          " "
        )
      );
      if (!haystack.includes(term)) return false;
    }

    if (
      input.category !== ALL_CATEGORIES &&
      offering.service.category !== input.category
    ) {
      return false;
    }

    if (
      input.priceMin !== null &&
      (offering.service.price === undefined ||
        offering.service.price < input.priceMin)
    ) {
      return false;
    }

    if (
      input.priceMax !== null &&
      (offering.service.price === undefined ||
        offering.service.price > input.priceMax)
    ) {
      return false;
    }

    return true;
  });
}

/** Ordena el resultado ya filtrado sin tocar el catálogo original. */
export function sortServiceOfferings(
  list: readonly ServiceOffering[],
  sort: CatalogSort
): ServiceOffering[] {
  const sorted = [...list];

  if (sort === "price-asc" || sort === "price-desc") {
    return sorted.sort((a, b) => {
      /* Las ofertas sin precio declarado van al final en cualquier
         dirección de orden. */
      const priceA = a.service.price;
      const priceB = b.service.price;

      if (priceA === undefined || priceB === undefined) {
        if (priceA === undefined && priceB === undefined) {
          return a.service.name.localeCompare(b.service.name);
        }
        return priceA === undefined ? 1 : -1;
      }

      const difference = sort === "price-asc" ? priceA - priceB : priceB - priceA;
      return difference || a.service.name.localeCompare(b.service.name);
    });
  }

  if (sort === "rating-desc") {
    return sorted.sort((a, b) => {
      /* La calificación es la del proveedor de la oferta; sin calificación
         declarada, la oferta va al final. */
      const ratingA = a.provider.rating;
      const ratingB = b.provider.rating;

      if (ratingA === undefined || ratingB === undefined) {
        if (ratingA === undefined && ratingB === undefined) {
          return a.service.name.localeCompare(b.service.name);
        }
        return ratingA === undefined ? 1 : -1;
      }

      const difference = ratingB - ratingA;
      if (difference !== 0) return difference;

      const reviewsA = a.provider.reviewCount ?? 0;
      const reviewsB = b.provider.reviewCount ?? 0;
      return (
        reviewsB - reviewsA || a.service.name.localeCompare(b.service.name)
      );
    });
  }

  // "Recomendados": el orden del catálogo maestro (respuesta de la API).
  return sorted;
}

/** Rango de precios real del catálogo, redondeado a miles. */
export function catalogPriceBounds(
  offerings: readonly ServiceOffering[]
): { min: number; max: number } {
  const prices = offerings
    .map((offering) => offering.service.price)
    .filter((price): price is number => price !== undefined);

  if (prices.length === 0) return { min: 0, max: 0 };

  return {
    min: Math.floor(Math.min(...prices) / 1000) * 1000,
    max: Math.ceil(Math.max(...prices) / 1000) * 1000,
  };
}

/** Convierte el valor de un campo de precio a número (vacío/inválido → null). */
export function parseCatalogPriceInput(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/** `50000` → `$50.000` (formato determinista, sin depender del ICU del runtime). */
export function formatCatalogPrice(amount: number): string {
  const digits = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `$${digits}`;
}

/** `45` → `45 minutos` (duración declarada por el catálogo). */
export function formatCatalogDuration(minutes: number): string {
  return `${minutes} minutos`;
}

/** `4.8` → `4,8` (calificación del proveedor, separador decimal local). */
export function formatCatalogRating(rating: number): string {
  return rating.toString().replace(".", ",");
}
