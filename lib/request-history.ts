/**
 * Modelo de fila y filtros del historial de solicitudes (`/requests`).
 *
 * La pantalla consume solicitudes reales (`GET /api/service-requests`) y
 * resuelve `petId`, `serviceId` y `providerId` con sus catálogos. Este módulo
 * solo contiene la representación de una fila, las opciones de filtro y el
 * filtrado en cliente; no conoce componentes ni realiza peticiones.
 *
 * Los estados son los del modelo (`pending`, `confirmed`, `completed`,
 * `cancelled`); nunca se traducen a valores distintos para la API.
 */

import type { ServiceRequestStatus } from "@/lib/service-requests-api";

/** Estado de una solicitud tal como lo devuelve la API. */
export type RequestStatusValue = ServiceRequestStatus;

/** Fila legible del historial. `id` es el `id` público de la solicitud. */
export interface RequestHistoryRow {
  id: string;
  /** Nombre del servicio o texto de respaldo si ya no está disponible. */
  service: string;
  /** Nombre de la mascota o texto de respaldo si ya no está disponible. */
  pet: string;
  /** `businessName ?? name` del proveedor, o texto de respaldo. */
  provider: string;
  /** Fecha ya formateada para la interfaz (p. ej. "10 nov 2026"). */
  date: string;
  /** Fecha local ISO (`YYYY-MM-DD`) para filtrar por mes; `""` sin fecha. */
  isoDate: string;
  /** Hora local ya formateada (p. ej. "11:30"); `"—"` sin fecha. */
  time: string;
  status: RequestStatusValue;
}

/** Textos de respaldo cuando una relación ya no está en el catálogo activo. */
export const UNAVAILABLE_RELATION_LABELS = {
  pet: "Mascota no disponible",
  service: "Servicio no disponible",
  provider: "Proveedor no disponible",
} as const;

/** Etiqueta visible de cada estado del modelo. */
export const REQUEST_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled: "Cancelada",
};

/** Opción de filtro con valor de dominio y etiqueta visible. */
export interface RequestFilterOption<T extends string> {
  value: T;
  label: string;
}

/** `"all"` o cualquiera de los estados reales del modelo. */
export type StatusFilter = "all" | ServiceRequestStatus;

/** `"all"`, mes natural actual o mes natural anterior. */
export type DateFilter = "all" | "current" | "previous";

export const STATUS_FILTER_OPTIONS: readonly RequestFilterOption<StatusFilter>[] =
  [
    { value: "all", label: "Todos los estados" },
    { value: "pending", label: REQUEST_STATUS_LABELS.pending },
    { value: "confirmed", label: REQUEST_STATUS_LABELS.confirmed },
    { value: "completed", label: REQUEST_STATUS_LABELS.completed },
    { value: "cancelled", label: REQUEST_STATUS_LABELS.cancelled },
  ];

export const DATE_FILTER_OPTIONS: readonly RequestFilterOption<DateFilter>[] = [
  { value: "all", label: "Todas las fechas" },
  { value: "current", label: "Este mes" },
  { value: "previous", label: "Mes anterior" },
];

export interface RequestFilterState {
  search: string;
  status: StatusFilter;
  date: DateFilter;
}

export const INITIAL_REQUEST_FILTERS: RequestFilterState = {
  search: "",
  status: "all",
  date: "all",
};

const MONTHS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;

export interface RequestHistorySchedule {
  date: string;
  isoDate: string;
  time: string;
}

/**
 * Convertir `scheduledAt` (ISO 8601) a la fecha y hora locales de la tabla.
 *
 * Se usan los getters locales para que la hora mostrada sea la que eligió el
 * usuario al crear la solicitud. `scheduledAt` es opcional en el modelo: sin
 * fecha se devuelve un texto explícito en lugar de inventar un valor.
 */
export function formatRequestHistorySchedule(
  value?: string
): RequestHistorySchedule {
  if (!value) {
    return { date: "Sin fecha", isoDate: "", time: "—" };
  }

  const scheduledAt = new Date(value);

  if (Number.isNaN(scheduledAt.getTime())) {
    return { date: "Sin fecha", isoDate: "", time: "—" };
  }

  const year = scheduledAt.getFullYear();
  const month = `${scheduledAt.getMonth() + 1}`.padStart(2, "0");
  const day = `${scheduledAt.getDate()}`.padStart(2, "0");
  const hours = `${scheduledAt.getHours()}`.padStart(2, "0");
  const minutes = `${scheduledAt.getMinutes()}`.padStart(2, "0");

  return {
    date: `${scheduledAt.getDate()} ${MONTHS[scheduledAt.getMonth()]} ${year}`,
    isoDate: `${year}-${month}-${day}`,
    time: `${hours}:${minutes}`,
  };
}

function matchesDate(
  isoDate: string,
  filter: DateFilter,
  reference: Date
): boolean {
  if (filter === "all") return true;
  if (!isoDate) return false;

  const [year, month] = isoDate.split("-").map(Number);
  if (!year || !month) return false;

  const requestMonth = year * 12 + (month - 1);
  const referenceMonth = reference.getFullYear() * 12 + reference.getMonth();
  const targetMonth =
    filter === "previous" ? referenceMonth - 1 : referenceMonth;

  return requestMonth === targetMonth;
}

/**
 * Aplicar búsqueda + estado + fecha sobre las filas reales del historial.
 *
 * La búsqueda no distingue mayúsculas y compara servicio, mascota, proveedor
 * e `id`. El filtro de estado usa los valores del modelo y el de fecha el mes
 * natural actual o anterior de la fecha de referencia.
 */
export function filterRequests(
  list: readonly RequestHistoryRow[],
  filters: RequestFilterState,
  reference: Date = new Date()
): RequestHistoryRow[] {
  const query = filters.search.trim().toLowerCase();

  return list.filter((request) => {
    if (filters.status !== "all" && request.status !== filters.status) {
      return false;
    }
    if (!matchesDate(request.isoDate, filters.date, reference)) return false;
    if (!query) return true;

    return [request.id, request.service, request.pet, request.provider].some(
      (value) => value.toLowerCase().includes(query)
    );
  });
}
