"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import RequestDetailActions from "@/components/requests/RequestDetailActions/RequestDetailActions";
import RequestDetailNotes from "@/components/requests/RequestDetailNotes/RequestDetailNotes";
import RequestDetailRecord from "@/components/requests/RequestDetailRecord/RequestDetailRecord";
import RequestDetailSummary from "@/components/requests/RequestDetailSummary/RequestDetailSummary";
import RequestStatus from "@/components/requests/RequestStatus/RequestStatus";
import { usePets } from "@/lib/use-pets";
import {
  fetchProviders,
  fetchServiceRequestById,
  fetchServices,
  isAbortError,
  ServiceRequestsApiError,
  type ProviderCatalogItem,
  type ServiceCatalogItem,
  type ServiceRequestDto,
} from "@/lib/service-requests-api";

/**
 * `400` (id que no es un ObjectId válido) y `404` (inexistente o de otro
 * usuario) llevan al mismo estado: la solicitud no se puede mostrar y no se
 * revela información de otras cuentas.
 */
function isRequestUnavailable(cause: unknown): boolean {
  return (
    cause instanceof ServiceRequestsApiError &&
    (cause.status === 400 || cause.status === 404)
  );
}

function toErrorMessage(cause: unknown): string {
  if (cause instanceof ServiceRequestsApiError) return cause.message;

  return "No pudimos cargar la solicitud. Inténtalo de nuevo.";
}

export interface RequestDetailViewProps {
  /** `id` real de la solicitud tomado del segmento `/requests/[id]`. */
  id: string;
}

/**
 * Vista cliente del detalle de una solicitud (`/requests/[id]`).
 *
 * Fuente de verdad: `GET /api/service-requests/[id]` (la sesión HTTP-only
 * identifica al usuario y la API comprueba la propiedad). Las referencias del
 * DTO (`petId`, `serviceId`, `providerId`) se resuelven con las mismas fuentes
 * que `/requests`: `usePets()`, `GET /api/services` y
 * `GET /api/providers?serviceId=`; sin endpoint de agregación nuevo.
 *
 * Estados: carga, error con reintento (sin datos falsos), solicitud no
 * encontrada y éxito con la información real de MongoDB. Las acciones de
 * modificación viven en `RequestDetailActions` (`PATCH
 * /api/service-requests/[id]`); esta vista aplica cada respuesta exitosa y
 * refresca el detalle cuando el PATCH choca con el estado actual.
 */
export default function RequestDetailView({ id }: RequestDetailViewProps) {
  const {
    pets,
    loading: petsLoading,
    error: petsError,
    reload: reloadPets,
  } = usePets();

  const [request, setRequest] = useState<ServiceRequestDto | null>(null);
  const [service, setService] = useState<ServiceCatalogItem | null>(null);
  const [provider, setProvider] = useState<ProviderCatalogItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      try {
        const loaded = await fetchServiceRequestById(id, controller.signal);

        /* Las relaciones se consultan una vez conocido el `serviceId` real. */
        const [serviceList, providerList] = await Promise.all([
          fetchServices(controller.signal),
          fetchProviders(loaded.serviceId, controller.signal),
        ]);

        if (controller.signal.aborted) return;

        setRequest(loaded);
        setService(
          serviceList.find((item) => item.id === loaded.serviceId) ?? null
        );
        setProvider(
          providerList.find((item) => item.id === loaded.providerId) ?? null
        );
        setError(null);
        setNotFound(false);
      } catch (cause) {
        if (controller.signal.aborted || isAbortError(cause)) return;

        if (isRequestUnavailable(cause)) {
          setNotFound(true);
          setError(null);
        } else {
          setError(toErrorMessage(cause));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void load();

    return () => controller.abort();
  }, [attempt, id]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setAttempt((current) => current + 1);
    void reloadPets();
  };

  /**
   * Re-consulta silenciosa del detalle tras un conflicto de estado
   * (`400`/`409` del PATCH: la operación se rechazó por el estado actual del
   * documento). Actualiza `request` con el estado real sin pasar por el
   * estado de carga completo ni re-consultar los catálogos, que no cambian
   * con un PATCH.
   */
  const refreshRequest = async () => {
    try {
      setRequest(await fetchServiceRequestById(id));
    } catch (cause) {
      if (isRequestUnavailable(cause)) {
        setNotFound(true);
      }

      /* En cualquier otro caso el mensaje de la acción permanece visible y
         el usuario conserva el reintento de la vista general. */
    }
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
          Cargando la solicitud…
        </p>
      </section>
    );
  }

  if (notFound) {
    return (
      <section className="flex flex-col items-start gap-3 rounded-card border border-border bg-surface p-6 shadow-card">
        <h1 className="text-form-title text-primary-500">
          Solicitud no encontrada
        </h1>
        <p className="text-description text-secondary">
          La solicitud no existe, ya no está disponible o no pertenece a esta
          cuenta.
        </p>
        <Button type="secondary" label="Ver mis solicitudes" href="/requests" />
      </section>
    );
  }

  if (combinedError) {
    return (
      <section
        role="alert"
        className="flex flex-col items-start gap-3 rounded-card border border-accent bg-surface p-6 shadow-card"
      >
        <h1 className="text-form-title text-primary-500">
          No pudimos cargar la solicitud
        </h1>
        <p className="text-description text-secondary">{combinedError}</p>
        <Button type="secondary" label="Reintentar" onClick={retry} />
      </section>
    );
  }

  if (!request) return null;

  const pet = pets.find((item) => item.id === request.petId);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-h2 text-ink">Detalle de la solicitud</h1>
        <RequestStatus status={request.status} />
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start">
        <RequestDetailSummary
          request={request}
          pet={pet}
          service={service ?? undefined}
          provider={provider ?? undefined}
        />

        <div className="flex min-w-0 flex-col gap-6">
          <RequestDetailNotes notes={request.notes} />
          <RequestDetailRecord
            id={request.id}
            createdAt={request.createdAt}
            updatedAt={request.updatedAt}
          />
        </div>
      </div>

      <RequestDetailActions
        request={request}
        onUpdated={(updated) => setRequest(updated)}
        onRefreshRequest={() => void refreshRequest()}
        onMissing={() => setNotFound(true)}
      />
    </>
  );
}
