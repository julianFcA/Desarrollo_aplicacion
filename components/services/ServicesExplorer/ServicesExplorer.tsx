"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import ChevronDown from "@/components/icons/chevron-down";
import ServiceCategories from "@/components/services/ServiceCategories/ServiceCategories";
import ServicesFilters from "@/components/services/ServicesFilters/ServicesFilters";
import ServicesGrid from "@/components/services/ServicesGrid/ServicesGrid";
import ServicesPagination from "@/components/services/ServicesPagination/ServicesPagination";
import ServicesToolbar from "@/components/services/ServicesToolbar/ServicesToolbar";
import {
  ALL_CATEGORIES,
  CATALOG_PAGE_SIZE,
  INITIAL_CATALOG_FILTERS,
  catalogCategories,
  catalogPriceBounds,
  filterServiceOfferings,
  parseCatalogPriceInput,
  sortServiceOfferings,
  type CatalogCategoryCount,
  type CatalogFilterState,
  type CatalogSort,
} from "@/components/services/catalog";
import {
  ServiceRequestsApiError,
  fetchServiceOfferings,
  isAbortError,
  type ServiceOffering,
} from "@/lib/service-requests-api";
import { cn } from "@/lib/cn";

const FILTERS_PANEL_ID = "services-filters-panel";

/** Breakpoint `xl` de Tailwind: en desktop los filtros son una columna. */
const DESKTOP_MEDIA_QUERY = "(min-width: 1280px)";

function subscribeDesktop(onChange: () => void) {
  const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

const getDesktopSnapshot = () =>
  window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
const getDesktopServerSnapshot = () => false;

function toCatalogErrorMessage(cause: unknown): string {
  if (cause instanceof ServiceRequestsApiError) return cause.message;

  return "No pudimos completar la operación. Inténtalo de nuevo.";
}

const ERROR_BANNER_CLASSES =
  "flex flex-col items-start gap-3 rounded-input border border-accent bg-accent-soft px-3.5 py-2.5 text-note text-accent-strong";

/**
 * Catálogo de Services con su lógica de cliente. El flujo de datos es:
 *
 * `GET /api/service-offerings` (ofertas activas `ProviderService` con su
 * servicio y su proveedor) → búsqueda/categoría → filtros de precio del
 * sidebar → ordenamiento → paginación → cards`.
 *
 * El estado (filtros, orden, página, favoritos) es local de la página; no hay
 * persistencia ni librería de estados externas. La búsqueda compara el nombre
 * del servicio y el del proveedor de la oferta; el resto de filtros lee el
 * lado del DTO que corresponde.
 */
export default function ServicesExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.get("q")?.trim() ?? "";

  /* Catálogo de ofertas: carga inicial y reintento explícito. */
  const [offerings, setOfferings] = useState<ServiceOffering[]>([]);
  const [offeringsLoading, setOfferingsLoading] = useState(true);
  const [offeringsError, setOfferingsError] = useState<string | null>(null);
  const [offeringsAttempt, setOfferingsAttempt] = useState(0);

  const [filters, setFilters] = useState<CatalogFilterState>(
    INITIAL_CATALOG_FILTERS
  );
  const [sort, setSort] = useState<CatalogSort>("recommended");
  const [favorites, setFavorites] = useState<readonly string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersPanelRef = useRef<HTMLDivElement>(null);
  const filtersToggleRef = useRef<HTMLButtonElement>(null);

  /* En desktop los filtros nunca son una hoja inferior. La media query se lee
     como store externo para que el bloqueo de scroll y el estado abierto se
     recalculen al cambiar de breakpoint (sin `setState` en efectos). */
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getDesktopServerSnapshot
  );
  const filtersSheetOpen = filtersOpen && !isDesktop;

  /* Catálogo de ofertas: carga inicial y reintento explícito. Los estados de
     carga se activan en el manejador del reintento, no en el cuerpo del
     efecto. */
  useEffect(() => {
    const controller = new AbortController();

    fetchServiceOfferings(controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;

        setOfferings(list);
        setOfferingsError(null);
      })
      .catch((cause) => {
        if (!controller.signal.aborted && !isAbortError(cause)) {
          setOfferingsError(toCatalogErrorMessage(cause));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setOfferingsLoading(false);
      });

    return () => controller.abort();
  }, [offeringsAttempt]);

  const retryOfferings = () => {
    setOfferings([]);
    setOfferingsLoading(true);
    setOfferingsError(null);
    setOfferingsAttempt((attempt) => attempt + 1);
  };

  /* Clave de la combinación activa (búsqueda + filtros + orden): cuando
     cambia, la página vuelve a 1 sin efectos ni recargas. `pageState` recuerda
     en qué página se estaba para la combinación actual. */
  const filterKey = [
    query,
    filters.category,
    filters.priceMin,
    filters.priceMax,
    sort,
  ].join("|");
  const [pageState, setPageState] = useState<{ key: string; page: number }>({
    key: filterKey,
    page: 1,
  });
  const page = pageState.key === filterKey ? pageState.page : 1;
  const setPage = (nextPage: number) =>
    setPageState({ key: filterKey, page: nextPage });

  const priceMin = parseCatalogPriceInput(filters.priceMin);
  const priceMax = parseCatalogPriceInput(filters.priceMax);

  /* Facetas derivadas del catálogo cargado (no hay valores de referencia
     hardcodeados). */
  const categories = useMemo(
    () => catalogCategories(offerings),
    [offerings]
  );
  const priceBounds = useMemo(() => catalogPriceBounds(offerings), [offerings]);

  /* Búsqueda + filtros combinados + ordenamiento. */
  const filtered = useMemo(
    () =>
      sortServiceOfferings(
        filterServiceOfferings(offerings, {
          query,
          category: filters.category,
          priceMin,
          priceMax,
        }),
        sort
      ),
    [offerings, query, filters.category, priceMin, priceMax, sort]
  );

  /* Conteo por categoría: respeta el resto de filtros pero no la categoría,
     para que la faceta muestre cuántos resultados aporta cada opción. */
  const categoryCounts = useMemo<CatalogCategoryCount[]>(() => {
    const base = filterServiceOfferings(offerings, {
      query,
      category: ALL_CATEGORIES,
      priceMin,
      priceMax,
    });

    return categories.map((category) => ({
      category,
      count: base.filter((offering) => offering.service.category === category)
        .length,
    }));
  }, [offerings, categories, query, priceMin, priceMax]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / CATALOG_PAGE_SIZE)
  );
  const currentPage = Math.min(page, totalPages);
  const visibleOfferings = filtered.slice(
    (currentPage - 1) * CATALOG_PAGE_SIZE,
    currentPage * CATALOG_PAGE_SIZE
  );

  const activeFilterCount = [
    filters.category !== ALL_CATEGORIES,
    priceMin !== null || priceMax !== null,
  ].filter(Boolean).length;

  const handleFiltersChange = (patch: Partial<CatalogFilterState>) => {
    setFilters((current) => ({ ...current, ...patch }));
  };

  const handleSortChange = (nextSort: CatalogSort) => {
    setSort(nextSort);
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_CATALOG_FILTERS);
    setSort("recommended");
    setPage(1);
    if (query) router.replace("/services");
  };

  const handleClearQuery = () => {
    router.replace("/services");
    setPage(1);
  };

  const handleToggleFavorite = (id: string) => {
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((favoriteId) => favoriteId !== id)
        : [...current, id]
    );
  };

  const closeFilters = () => {
    setFiltersOpen(false);
    filtersToggleRef.current?.focus();
  };

  /* Hoja inferior de filtros (mobile/tablet): bloquea el scroll del documento,
     mueve el foco al panel y cierra con Escape. En desktop no se bloquea nada
     porque los filtros son una columna en el flujo. */
  useEffect(() => {
    if (!filtersSheetOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFiltersOpen(false);
        filtersToggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    filtersPanelRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [filtersSheetOpen]);

  /* Carga y error del catálogo: estados completos antes que facetas a medias
     (sin conteos ni precios de relleno). */
  if (offeringsError) {
    return (
      <div role="alert" className={ERROR_BANNER_CLASSES}>
        <p>{offeringsError}</p>
        <Button
          type="secondary"
          label="Reintentar catálogo"
          onClick={retryOfferings}
        />
      </div>
    );
  }

  if (offeringsLoading) {
    return (
      <div
        aria-hidden="true"
        className="min-h-[420px] rounded-card-lg border border-border bg-surface"
      />
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6 xl:gap-8">
      <ServiceCategories
        categories={categories}
        value={filters.category}
        onChange={(category) => handleFiltersChange({ category })}
      />

      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-[288px_minmax(0,1fr)] xl:items-start">
        {/* Filtros: columna propia y sticky en desktop; en mobile/tablet, hoja
            inferior a pantalla completa lanzada desde el botón (sin crear un
            segundo Aside global). */}
        <div className="flex min-w-0 flex-col gap-3 xl:sticky xl:top-28 xl:self-start">
          <div
            role="group"
            aria-label="Filtros del catálogo"
            className="flex items-center gap-2 xl:hidden"
          >
            <button
              ref={filtersToggleRef}
              type="button"
              onClick={() => setFiltersOpen(true)}
              aria-expanded={filtersSheetOpen}
              aria-controls={FILTERS_PANEL_ID}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-button border-[0.8px] border-border-button bg-surface px-4 text-control font-medium whitespace-nowrap text-primary-700 transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              {activeFilterCount > 0
                ? `Filtros (${activeFilterCount})`
                : "Filtros"}
              <ChevronDown
                aria-hidden="true"
                className="size-4 shrink-0 rotate-180"
              />
            </button>

            <Button
              type="secondary"
              label="Limpiar filtros"
              onClick={handleClearFilters}
              className="shrink-0"
            />
          </div>

          {/* Backdrop de la hoja inferior (decorativo, cierra al pulsar). */}
          <div
            aria-hidden="true"
            onClick={closeFilters}
            className={cn(
              "fixed inset-0 z-60 bg-overlay backdrop-blur-lg transition-opacity duration-300 xl:hidden",
              filtersSheetOpen
                ? "opacity-100"
                : "pointer-events-none opacity-0"
            )}
          />

          {/* Hoja inferior: sube desde abajo a todo el ancho y por encima del
              contenido. En `xl` vuelve al flujo como columna lateral. */}
          <div
            ref={filtersPanelRef}
            id={FILTERS_PANEL_ID}
            tabIndex={-1}
            /* Cerrado sigue renderizado (para poder animar el deslizamiento)
               pero fuera de la vista, sin interacción y fuera del árbol de
               accesibilidad. En desktop nunca se inactiva. */
            inert={!filtersSheetOpen && !isDesktop ? true : undefined}
            className={cn(
              "fixed inset-x-0 bottom-0 z-70 max-h-[85dvh] overflow-y-auto rounded-t-card-lg bg-surface shadow-float transition-[translate] duration-300 ease-out focus:outline-none",
              filtersSheetOpen
                ? "translate-y-0"
                : "pointer-events-none translate-y-full",
              /* En `xl` el panel es la columna lateral: recupera la interacción
                 que el estado cerrado de la hoja desactiva. */
              "xl:static xl:z-auto xl:pointer-events-auto xl:max-h-none xl:translate-y-0 xl:overflow-visible xl:rounded-none xl:bg-transparent xl:shadow-none xl:transition-none"
            )}
          >
            <ServicesFilters
              filters={filters}
              totalCount={filtered.length}
              categoryCounts={categoryCounts}
              priceBounds={priceBounds}
              onChange={handleFiltersChange}
              onClear={handleClearFilters}
              onClose={closeFilters}
              onApply={closeFilters}
              className="max-xl:rounded-none max-xl:border-0 max-xl:shadow-none"
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <ServicesToolbar
            resultCount={filtered.length}
            sort={sort}
            onSortChange={handleSortChange}
            query={query}
            onClearQuery={handleClearQuery}
          />

          <ServicesGrid
            offerings={visibleOfferings}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onClearFilters={handleClearFilters}
          />

          <ServicesPagination
            page={currentPage}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        </div>
      </div>
    </div>
  );
}
