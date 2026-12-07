import MapPin from "@/components/icons/map-pin";
import Star from "@/components/icons/star";
import type { Pet } from "@/lib/pets";
import {
  formatRequestHistorySchedule,
  UNAVAILABLE_RELATION_LABELS,
} from "@/lib/request-history";
import type {
  ProviderCatalogItem,
  ServiceCatalogItem,
  ServiceRequestDto,
} from "@/lib/service-requests-api";

export interface RequestDetailSummaryProps {
  /** Solicitud real obtenida de `GET /api/service-requests/[id]`. */
  request: ServiceRequestDto;
  /** Mascota resuelta con `usePets()`; ausente si ya no está activa. */
  pet?: Pet;
  /** Servicio resuelto con `GET /api/services`; ausente si salió del catálogo. */
  service?: ServiceCatalogItem;
  /** Proveedor resuelto con `GET /api/providers?serviceId=`; ausente si la
   *  relación con el servicio dejó de estar activa. */
  provider?: ProviderCatalogItem;
}

function formatRating(rating: number): string {
  return rating.toFixed(1).replace(".", ",");
}

/**
 * Tarjeta principal del detalle: franja primary con el servicio (el dato más
 * identificativo de la solicitud) y la ficha con mascota, proveedor y
 * fecha/hora programada (patrón de card de `ServiceRequestSummary`).
 *
 * Cada relación ausente muestra su texto de respaldo ("Mascota no
 * disponible", etc.) en lugar de inventar datos, y sin `scheduledAt` se
 * muestra "Sin fecha".
 */
export default function RequestDetailSummary({
  request,
  pet,
  service,
  provider,
}: RequestDetailSummaryProps) {
  const schedule = formatRequestHistorySchedule(request.scheduledAt);
  const providerLocation = [provider?.city, provider?.address]
    .filter((part): part is string => Boolean(part))
    .join(" · ");

  return (
    <section
      aria-labelledby="request-detail-summary-title"
      className="flex min-w-0 flex-col overflow-hidden rounded-card-lg border border-border bg-surface shadow-card"
    >
      <header className="bg-primary-500 px-5 py-4">
        <h2
          id="request-detail-summary-title"
          className="text-form-title font-bold text-surface"
        >
          {service?.name ?? UNAVAILABLE_RELATION_LABELS.service}
        </h2>
        {service?.durationMinutes !== undefined ? (
          <p className="text-note text-surface">
            {service.durationMinutes} minutos
          </p>
        ) : null}
      </header>

      <div className="flex flex-col gap-5 p-5">
        <dl className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <dt className="text-note text-secondary">Mascota</dt>
            <dd className="text-control-sm font-bold text-body">
              {pet
                ? pet.breed
                  ? `${pet.name} · ${pet.breed}`
                  : pet.name
                : UNAVAILABLE_RELATION_LABELS.pet}
            </dd>
          </div>

          <div className="flex flex-col gap-1">
            <dt className="text-note text-secondary">Proveedor del servicio</dt>
            <dd className="flex flex-col gap-1">
              <span className="text-control-sm font-bold text-body">
                {provider
                  ? (provider.businessName ?? provider.name)
                  : UNAVAILABLE_RELATION_LABELS.provider}
              </span>

              {providerLocation ? (
                <span className="flex items-center gap-1.5 text-note text-secondary">
                  <MapPin
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-primary-600"
                  />
                  <span className="min-w-0">{providerLocation}</span>
                </span>
              ) : null}

              {provider?.rating !== undefined ? (
                <span className="flex items-center gap-1.5 text-note text-secondary">
                  <Star
                    aria-hidden="true"
                    className="size-3.5 shrink-0 fill-accent text-accent"
                  />
                  <span>
                    {formatRating(provider.rating)}
                    {provider.reviewCount !== undefined
                      ? ` · ${provider.reviewCount} reseñas`
                      : ""}
                  </span>
                </span>
              ) : null}
            </dd>
          </div>

          <div className="flex flex-col gap-1">
            <dt className="text-note text-secondary">Fecha y hora</dt>
            <dd
              className={
                request.scheduledAt
                  ? "text-control-sm font-bold text-body"
                  : "text-control-sm text-secondary"
              }
            >
              {request.scheduledAt
                ? `${schedule.date} · ${schedule.time}`
                : "Sin fecha"}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
