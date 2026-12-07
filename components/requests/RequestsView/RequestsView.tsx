"use client";

import { useEffect, useMemo, useState } from "react";
import Button from "@/components/ui/Button";
import RequestHistoryCard from "@/components/requests/RequestHistoryCard/RequestHistoryCard";
import RequestStats from "@/components/requests/RequestStats/RequestStats";
import { usePets } from "@/lib/use-pets";
import {
  fetchProviders,
  fetchServiceRequests,
  fetchServices,
  isAbortError,
  ServiceRequestsApiError,
  type ProviderCatalogItem,
  type ServiceCatalogItem,
  type ServiceRequestDto,
} from "@/lib/service-requests-api";
import {
  formatRequestHistorySchedule,
  UNAVAILABLE_RELATION_LABELS,
  type RequestHistoryRow,
} from "@/lib/request-history";

function toErrorMessage(cause: unknown): string {
  if (cause instanceof ServiceRequestsApiError) return cause.message;

  return "No pudimos cargar tus solicitudes. Inténtalo de nuevo.";
}

/** Fecha de orden: `scheduledAt` y, si falta, `createdAt`. */
function toSortTime(request: ServiceRequestDto): number {
  const value = request.scheduledAt ?? request.createdAt;
  const time = new Date(value).getTime();

  return Number.isNaN(time) ? 0 : time;
}

/**
 * Vista cliente del Historial de Solicitudes (`/requests`).
 *
 * Fuente de verdad: `GET /api/service-requests` (la sesión HTTP-only
 * identifica al usuario). Para mostrar nombres legibles resuelve las
 * referencias con `GET /api/services`, `GET /api/providers?serviceId=` y
 * `usePets()`; no crea endpoints de agregación ni usa datos estáticos.
 *
 * Mientras carga muestra un estado propio, y ante un error ofrece reintento
 * sin sustituirlo por datos de referencia. Las estadísticas se calculan a
 * partir de las solicitudes reales.
 */
export default function RequestsView() {
  const {
    pets,
    loading: petsLoading,
    error: petsError,
    reload: reloadPets,
  } = usePets();

  const [requests, setRequests] = useState<ServiceRequestDto[]>([]);
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [providersByService, setProvidersByService] = useState<
    Record<string, ProviderCatalogItem[]>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      try {
        const [requestList, serviceList] = await Promise.all([
          fetchServiceRequests(controller.signal),
          fetchServices(controller.signal),
        ]);

        /* Los proveedores se consultan por servicio; se deduplican para no
           repetir peticiones cuando varias solicitudes comparten servicio. */
        const serviceIds = [
          ...new Set(requestList.map((request) => request.serviceId)),
        ];

        const providerLists = await Promise.all(
          serviceIds.map(async (serviceId) => {
            const providers = await fetchProviders(
              serviceId,
              controller.signal
            );

            return [serviceId, providers] as const;
          })
        );

        if (controller.signal.aborted) return;

        setRequests(requestList);
        setServices(serviceList);
        setProvidersByService(Object.fromEntries(providerLists));
        setError(null);
      } catch (cause) {
        if (!controller.signal.aborted && !isAbortError(cause)) {
          setError(toErrorMessage(cause));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void load();

    return () => controller.abort();
  }, [attempt]);

  const rows = useMemo<RequestHistoryRow[]>(() => {
    const petsById = new Map(pets.map((pet) => [pet.id, pet]));
    const servicesById = new Map(
      services.map((service) => [service.id, service])
    );
    const providersById = new Map<string, ProviderCatalogItem>();

    for (const providers of Object.values(providersByService)) {
      for (const provider of providers) {
        providersById.set(provider.id, provider);
      }
    }

    return [...requests]
      .sort((a, b) => toSortTime(b) - toSortTime(a))
      .map((request) => {
        const provider = providersById.get(request.providerId);
        const schedule = formatRequestHistorySchedule(request.scheduledAt);

        return {
          id: request.id,
          service:
            servicesById.get(request.serviceId)?.name ??
            UNAVAILABLE_RELATION_LABELS.service,
          pet: petsById.get(request.petId)?.name ?? UNAVAILABLE_RELATION_LABELS.pet,
          provider: provider
            ? (provider.businessName ?? provider.name)
            : UNAVAILABLE_RELATION_LABELS.provider,
          date: schedule.date,
          isoDate: schedule.isoDate,
          time: schedule.time,
          status: request.status,
        };
      });
  }, [requests, pets, services, providersByService]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setAttempt((current) => current + 1);
    void reloadPets();
  };

  const combinedError = error ?? petsError;
  const isLoading = loading || petsLoading;

  if (isLoading) {
    return (
      <section
        aria-busy="true"
        className="rounded-card border border-border bg-surface p-6 shadow-card"
      >
        <p role="status" className="text-description text-secondary">
          Cargando tus solicitudes…
        </p>
      </section>
    );
  }

  if (combinedError) {
    return (
      <section
        role="alert"
        className="flex flex-col items-start gap-3 rounded-card border border-accent bg-surface p-6 shadow-card"
      >
        <h2 className="text-form-title text-primary-500">
          No pudimos cargar tus solicitudes
        </h2>
        <p className="text-description text-secondary">{combinedError}</p>
        <Button type="secondary" label="Reintentar" onClick={retry} />
      </section>
    );
  }

  const pending = rows.filter(({ status }) => status === "pending").length;
  const confirmed = rows.filter(({ status }) => status === "confirmed").length;

  return (
    <>
      <RequestStats
        total={rows.length}
        pending={pending}
        confirmed={confirmed}
      />
      <RequestHistoryCard requests={rows} />
    </>
  );
}
