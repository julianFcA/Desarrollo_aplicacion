"use client";

import Image from "next/image";
import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Clock3 from "@/components/icons/clock-3";
import Heart from "@/components/icons/heart";
import MapPin from "@/components/icons/map-pin";
import PawPrint from "@/components/icons/paw-print";
import Star from "@/components/icons/star";
import {
  formatCatalogDuration,
  formatCatalogPrice,
  formatCatalogRating,
  offeringProviderName,
} from "@/components/services/catalog";
import type { ServiceOffering } from "@/lib/service-requests-api";

export interface ServiceCardProps {
  offering: ServiceOffering;
  favorite: boolean;
  onToggleFavorite: (id: string) => void;
}

/**
 * Tarjeta de una oferta del catálogo (`GET /api/service-offerings`): la
 * relación activa entre un servicio y el proveedor que lo ofrece. Todo el
 * contenido viene del DTO (`id` de la relación, `service`, `provider`); el
 * favorito es un estado local de la card gestionado por `ServicesExplorer`.
 *
 * El proveedor, la ciudad y la calificación son los de ESA relación: la card
 * no elige un proveedor, muestra el suyo. "Ver Detalles" transporta
 * `serviceId + providerId` para que el detalle y el formulario conserven la
 * decisión.
 */
export default function ServiceCard({
  offering,
  favorite,
  onToggleFavorite,
}: ServiceCardProps) {
  const { service, provider } = offering;
  const providerName = offeringProviderName(provider);

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-card-lg border border-border bg-surface shadow-card transition-shadow hover:shadow-float">
      <div className="relative h-44 w-full overflow-hidden bg-surface-muted">
        {service.imageUrl ? (
          <Image
            src={service.imageUrl}
            alt={`${service.name} · ${providerName}`}
            fill
            sizes="(min-width: 1536px) 30vw, (min-width: 1280px) 45vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-full items-center justify-center text-primary-600"
          >
            <PawPrint className="size-10" />
          </span>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <Badge>{service.category}</Badge>

          <button
            type="button"
            aria-pressed={favorite}
            aria-label={
              favorite
                ? `Quitar ${service.name} de favoritos`
                : `Guardar ${service.name} en favoritos`
            }
            onClick={() => onToggleFavorite(offering.id)}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-secondary shadow-card transition-colors hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            <Heart
              aria-hidden="true"
              className={
                favorite
                  ? "size-[18px] fill-accent text-accent"
                  : "size-[18px]"
              }
            />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-col gap-1">
          <h3 className="text-service-name font-bold text-primary-500">
            {service.name}
          </h3>
          <p className="text-control-sm text-secondary">{service.description}</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <p className="flex items-center gap-1.5 text-control-sm text-body">
            <Link
              href={`/providers/${provider.id}`}
              className="min-w-0 truncate text-primary-600 transition-colors hover:text-primary-500 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
            >
              {providerName}
            </Link>
          </p>

          {provider.city ? (
            <p className="flex items-center gap-1.5 text-support text-secondary">
              <MapPin
                aria-hidden="true"
                className="size-4 shrink-0 text-primary-600"
              />
              <span className="min-w-0 truncate">{provider.city}</span>
            </p>
          ) : null}

          {provider.rating !== undefined ? (
            <p className="flex items-center gap-1 text-support">
              <Star
                aria-hidden="true"
                className="size-3.5 shrink-0 fill-accent text-accent"
              />
              <span className="font-bold text-body">
                {formatCatalogRating(provider.rating)}
              </span>
              {provider.reviewCount !== undefined ? (
                <span className="text-secondary">({provider.reviewCount})</span>
              ) : null}
            </p>
          ) : null}

          {service.durationMinutes !== undefined ? (
            <p className="flex items-center gap-1.5 text-support text-secondary">
              <Clock3
                aria-hidden="true"
                className="size-4 shrink-0 text-primary-600"
              />
              {formatCatalogDuration(service.durationMinutes)}
            </p>
          ) : null}
        </div>

        <div className="mt-auto flex flex-col gap-3 border-t border-border pt-3">
          <p className="flex flex-wrap items-baseline gap-x-1">
            {service.price !== undefined ? (
              <>
                <span className="text-note text-secondary">Desde</span>
                <span className="text-price font-bold text-primary-500">
                  {formatCatalogPrice(service.price)}
                </span>
              </>
            ) : (
              <span className="text-note text-secondary">
                Precio no disponible
              </span>
            )}
          </p>

          <Button
            type="secondary"
            label="Ver Detalles"
            href={`/services/${service.id}?providerId=${provider.id}`}
            className="w-full justify-center"
          />
        </div>
      </div>
    </article>
  );
}
