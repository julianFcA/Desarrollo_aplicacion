import Link from "next/link";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import HeartHandshake from "@/components/icons/heart-handshake";
import Info from "@/components/icons/info";
import ServiceProviderCard from "@/components/services/ServiceProviderCard/ServiceProviderCard";
import {
  formatCatalogRating,
  offeringProviderName,
} from "@/components/services/catalog";
import type {
  ProviderCatalogItem,
  ServiceCatalogItem,
} from "@/lib/service-requests-api";

export interface ServiceProvidersProps {
  service: ServiceCatalogItem;
  /** Proveedor de la oferta (`?providerId=`); ausente sin elección explícita. */
  selectedProvider?: ProviderCatalogItem;
  /** Otros proveedores activos del mismo servicio. */
  otherProviders: readonly ProviderCatalogItem[];
}

/** Contenedor del bloque, heredado del card de proveedor del detalle legacy. */
const CARD_CLASSES =
  "flex flex-col gap-3 rounded-card border border-border bg-surface-muted p-4";

const CHIP_CLASSES =
  "flex size-9 shrink-0 items-center justify-center rounded-emblem bg-surface text-primary-600";

/** Metadato corto del proveedor: `Bogotá · 4,8 (128)`. */
function providerMeta(provider: ProviderCatalogItem): string {
  const parts: string[] = [];

  if (provider.city) parts.push(provider.city);
  if (provider.rating !== undefined) {
    parts.push(
      `${formatCatalogRating(provider.rating)}${
        provider.reviewCount !== undefined
          ? ` (${provider.reviewCount})`
          : ""
      }`
    );
  }

  return parts.join(" · ");
}

/** Enlace hacia la oferta de otro proveedor del mismo servicio. */
function ProviderLink({
  service,
  provider,
}: {
  service: ServiceCatalogItem;
  provider: ProviderCatalogItem;
}) {
  const meta = providerMeta(provider);

  return (
    <li className="flex flex-col gap-0.5">
      <Link
        href={`/services/${service.id}?providerId=${provider.id}`}
        className="inline-flex w-fit items-center gap-1 text-note font-bold text-primary-600 transition-colors hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        {offeringProviderName(provider)}
        <ArrowUpRight aria-hidden="true" className="size-3.5" />
      </Link>
      {meta ? <p className="text-note text-secondary">{meta}</p> : null}
    </li>
  );
}

/**
 * Proveedores del servicio en el detalle.
 *
 * El proveedor de la oferta llega decidido desde la card (`?providerId=`):
 * no hay selector. Sin él, la página solo puede resolver de forma
 * determinística cuando el servicio tiene un único proveedor activo; con
 * varios se listan como enlaces (cada uno abre la oferta de ese proveedor)
 * sin elegir ninguno en silencio. Cuando la oferta ya está elegida, los
 * demás proveedores aparecen como información secundaria.
 */
export default function ServiceProviders({
  service,
  selectedProvider,
  otherProviders,
}: ServiceProvidersProps) {
  const totalProviders =
    otherProviders.length + (selectedProvider ? 1 : 0);

  if (totalProviders === 0) {
    return (
      <div className={CARD_CLASSES}>
        <div className="flex items-start gap-3">
          <span className={CHIP_CLASSES}>
            <Info aria-hidden="true" className="size-4.5" />
          </span>
          <p className="text-control-sm text-secondary">
            Este servicio no tiene proveedores disponibles actualmente.
          </p>
        </div>
      </div>
    );
  }

  if (!selectedProvider) {
    /* Entrada directa sin `?providerId=` a un servicio con varios
       proveedores: ninguna oferta está elegida, así que se listan. */
    return (
      <div className={CARD_CLASSES}>
        <div className="flex items-start gap-3">
          <span className={CHIP_CLASSES}>
            <HeartHandshake aria-hidden="true" className="size-4.5" />
          </span>

          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-note text-secondary">Servicio ofrecido por</p>
            <p className="text-control-sm font-bold text-body">
              {totalProviders} proveedores disponibles
            </p>
          </div>
        </div>

        <ul className="flex flex-col gap-2.5">
          {otherProviders.map((provider) => (
            <ProviderLink
              key={provider.id}
              service={service}
              provider={provider}
            />
          ))}
        </ul>

        <p className="text-note text-secondary">
          Elige un proveedor para ver su oferta y solicitar el servicio.
        </p>
      </div>
    );
  }

  return (
    <div className={CARD_CLASSES}>
      <ServiceProviderCard provider={selectedProvider} />

      {otherProviders.length > 0 ? (
        <div className="flex flex-col gap-2.5 border-t border-border pt-3">
          <p className="text-note text-secondary">También lo ofrecen:</p>
          <ul className="flex flex-col gap-2.5">
            {otherProviders.map((provider) => (
              <ProviderLink
                key={provider.id}
                service={service}
                provider={provider}
              />
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
