import Button from "@/components/ui/Button";
import Check from "@/components/icons/check";
import MapPin from "@/components/icons/map-pin";
import Star from "@/components/icons/star";
import type { Pet } from "@/lib/pets";
import {
  formatRequestPrice,
  type RequestFormStatus,
} from "@/lib/request-service";
import type {
  ProviderCatalogItem,
  ServiceCatalogItem,
} from "@/lib/service-requests-api";

export interface ServiceRequestSummaryProps {
  status: RequestFormStatus;
  pet?: Pet;
  service?: ServiceCatalogItem;
  provider?: ProviderCatalogItem;
  /** `Jue, 12 nov 2026 · 10:00` o `null` si falta la selección. */
  dateTimeLabel: string | null;
  /** Bloquea el envío mientras el catálogo o los proveedores no están listos. */
  submitDisabled: boolean;
  createdRequestId?: string;
}

function formatRating(rating: number): string {
  return rating.toFixed(1).replace(".", ",");
}

/**
 * Card "Resumen de la solicitud": cabecera en el color primary del sistema y
 * el detalle de la solicitud (mascota, servicio, fecha/hora, proveedor y
 * precio) generado a partir de los DTOs reales del catálogo.
 *
 * El botón principal es `type="submit"` del `<form>` que envuelve las dos
 * columnas. Tras un POST correcto se conserva el ID de la solicitud y se
 * ofrece el enlace al historial.
 */
export default function ServiceRequestSummary({
  status,
  pet,
  service,
  provider,
  dateTimeLabel,
  submitDisabled,
  createdRequestId,
}: ServiceRequestSummaryProps) {
  const isSubmitted = status === "submitted";
  const isSubmitting = status === "submitting";
  const providerLocation = [provider?.city, provider?.address]
    .filter((part): part is string => Boolean(part))
    .join(" · ");

  return (
    <aside
      aria-labelledby="request-summary-title"
      className="flex min-w-0 flex-col overflow-hidden rounded-card-lg border border-border bg-surface shadow-card"
    >
      <header className="bg-primary-500 px-5 py-4">
        <h2
          id="request-summary-title"
          className="text-form-title font-bold text-surface"
        >
          Resumen de la solicitud
        </h2>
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
                : "Sin seleccionar"}
            </dd>
          </div>

          <div className="flex flex-col gap-1">
            <dt className="text-note text-secondary">Servicio</dt>
            <dd className="flex flex-col gap-1">
              <span className="text-control-sm font-bold text-body">
                {service?.name ?? "Sin seleccionar"}
              </span>
              {service ? (
                <span className="text-note text-secondary">
                  {service.durationMinutes !== undefined
                    ? `${service.durationMinutes} minutos`
                    : "Duración no disponible"}
                </span>
              ) : null}
            </dd>
          </div>

          <div className="flex flex-col gap-1">
            <dt className="text-note text-secondary">Fecha y hora</dt>
            <dd
              className={
                dateTimeLabel
                  ? "text-control-sm font-bold text-body"
                  : "text-control-sm text-secondary"
              }
            >
              {dateTimeLabel ?? "Sin seleccionar"}
            </dd>
          </div>

          <div className="flex flex-col gap-1">
            <dt className="text-note text-secondary">Proveedor del servicio</dt>
            <dd className="flex flex-col gap-1">
              <span className="text-control-sm font-bold text-body">
                {provider
                  ? (provider.businessName ?? provider.name)
                  : "Sin seleccionar"}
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
        </dl>

        <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-4">
          <span className="text-control-sm text-body">Precio estimado</span>
          <p className="text-price font-bold text-primary-500">
            {service?.price !== undefined
              ? formatRequestPrice(service.price)
              : "No disponible"}
          </p>
        </div>

        <p className="text-note text-secondary">
          Paga directamente en la clínica. No se realizará ningún cargo ahora.
        </p>

        <Button
          submit
          label={isSubmitted ? "Solicitud enviada" : "Solicitar Servicio"}
          state={
            isSubmitting
              ? "loading"
              : isSubmitted || submitDisabled
                ? "disabled"
                : "default"
          }
          rightIcon={
            isSubmitted ? (
              <Check aria-hidden="true" className="size-5" />
            ) : undefined
          }
          className="w-full justify-center"
        />

        {isSubmitted ? (
          <div className="flex flex-col gap-2">
            {createdRequestId ? (
              <p className="text-center text-note text-secondary">
                Solicitud <span className="font-bold">{createdRequestId}</span>{" "}
                creada correctamente.
              </p>
            ) : null}
            <Button
              href="/requests"
              type="secondary"
              label="Ver mis solicitudes"
              className="w-full justify-center"
            />
          </div>
        ) : (
          <p className="text-center text-note text-secondary">
            Al enviar, aceptas las condiciones del servicio y la política de
            privacidad.
          </p>
        )}
      </div>
    </aside>
  );
}
