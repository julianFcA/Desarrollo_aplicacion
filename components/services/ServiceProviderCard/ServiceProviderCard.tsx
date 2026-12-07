import Link from "next/link";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import HeartHandshake from "@/components/icons/heart-handshake";
import MapPin from "@/components/icons/map-pin";
import Star from "@/components/icons/star";
import type { ProviderCatalogItem } from "@/lib/service-requests-api";

export interface ServiceProviderCardProps {
  provider: ProviderCatalogItem;
  /** Encabezado del bloque; cambia cuando se muestra el proveedor elegido. */
  title?: string;
}

/**
 * Ficha de un proveedor real del catálogo: nombre comercial, razón social
 * cuando difiere, calificación y ciudad con dirección, todo opcional según el
 * DTO. El proveedor se identifica por su `id`; los nombres solo se muestran.
 *
 * "Conocer al proveedor" enlaza al detalle real por ObjectId
 * (`/providers/<providerId>`); no hay slugs ni identificadores derivados del
 * nombre.
 */
export default function ServiceProviderCard({
  provider,
  title = "Servicio ofrecido por",
}: ServiceProviderCardProps) {
  const displayName = provider.businessName ?? provider.name;
  const location = [provider.city, provider.address]
    .filter(Boolean)
    .join(" · ");
  const hasLocation = location !== "";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-emblem bg-surface text-primary-600">
          <HeartHandshake aria-hidden="true" className="size-4.5" />
        </span>

        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-note text-secondary">{title}</p>
          <p className="text-control-sm font-bold text-body">
            <span className="min-w-0">{displayName}</span>
          </p>
          {provider.businessName && provider.businessName !== provider.name ? (
            <p className="text-note text-secondary">{provider.name}</p>
          ) : null}
        </div>
      </div>

      {(provider.rating !== undefined || hasLocation) && (
        <ul className="flex flex-col gap-1.5">
          {provider.rating !== undefined ? (
            <li className="flex items-center gap-1 text-support">
              <Star
                aria-hidden="true"
                className="size-3.5 shrink-0 fill-accent text-accent"
              />
              <span className="font-bold text-body">
                {provider.rating.toString().replace(".", ",")}
              </span>
              {provider.reviewCount !== undefined ? (
                <span className="text-secondary">({provider.reviewCount})</span>
              ) : null}
            </li>
          ) : null}

          {hasLocation ? (
            <li className="flex items-center gap-1.5 text-support text-secondary">
              <MapPin
                aria-hidden="true"
                className="size-4 shrink-0 text-primary-600"
              />
              <span className="min-w-0 truncate">{location}</span>
            </li>
          ) : null}
        </ul>
      )}

      <Link
        href={`/providers/${provider.id}`}
        className="inline-flex w-fit items-center gap-1 text-note font-bold text-primary-600 transition-colors hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        Conocer al proveedor
        <ArrowUpRight aria-hidden="true" className="size-3.5" />
      </Link>
    </div>
  );
}
