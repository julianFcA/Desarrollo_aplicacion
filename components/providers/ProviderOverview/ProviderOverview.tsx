import Image from "next/image";
import MapPin from "@/components/icons/map-pin";
import PawPrint from "@/components/icons/paw-print";
import Star from "@/components/icons/star";
import type { ProviderCatalogItem } from "@/lib/service-requests-api";

export interface ProviderOverviewProps {
  /** Proveedor activo tal como lo serializa `GET /api/providers`. */
  provider: ProviderCatalogItem;
}

/**
 * Hero del proveedor: imagen, nombre, valoración, ciudad y descripción.
 *
 * Solo se pinta información de `Provider`: no hay categoría, sello de
 * verificación, estadísticas ni valoraciones inventadas porque el modelo no
 * los declara. Si el proveedor no tiene `imageUrl` se muestra el chip de pata.
 */
export default function ProviderOverview({ provider }: ProviderOverviewProps) {
  const displayName = provider.businessName ?? provider.name;
  const showLegalName =
    provider.businessName !== undefined &&
    provider.businessName !== provider.name;
  const hasMeta =
    provider.rating !== undefined || provider.city !== undefined;

  return (
    <section className="overflow-hidden rounded-card-lg border border-border bg-surface shadow-card">
      <div className="relative aspect-2/1 w-full bg-chip">
        {provider.imageUrl ? (
          <Image
            src={provider.imageUrl}
            alt={displayName}
            fill
            preload
            sizes="(min-width: 1280px) 680px, (min-width: 768px) 80vw, 100vw"
            className="object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-full items-center justify-center text-primary-600"
          >
            <PawPrint className="size-12" />
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3 p-5 xl:p-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-h2 text-primary-500">{displayName}</h1>
          {showLegalName ? (
            <p className="text-note text-secondary">{provider.name}</p>
          ) : null}
        </div>

        {hasMeta ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-support text-secondary">
            {provider.rating !== undefined ? (
              <span className="flex items-center gap-1.5">
                <Star
                  aria-hidden="true"
                  className="size-4 fill-accent text-accent"
                />
                <span className="font-bold text-body">
                  {provider.rating.toString().replace(".", ",")}
                </span>
                {provider.reviewCount !== undefined ? (
                  <span>({provider.reviewCount} reseñas)</span>
                ) : null}
              </span>
            ) : null}

            {provider.rating !== undefined && provider.city !== undefined ? (
              <span aria-hidden="true">·</span>
            ) : null}

            {provider.city !== undefined ? (
              <span className="flex items-center gap-1.5">
                <MapPin aria-hidden="true" className="size-4 text-secondary" />
                {provider.city}
              </span>
            ) : null}
          </div>
        ) : null}

        <p className="text-control-sm text-secondary">{provider.description}</p>
      </div>
    </section>
  );
}
