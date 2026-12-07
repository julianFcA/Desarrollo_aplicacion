import type { ComponentType, SVGProps } from "react";
import Link from "next/link";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import Footprints from "@/components/icons/footprints";
import GraduationCap from "@/components/icons/graduation-cap";
import HeartHandshake from "@/components/icons/heart-handshake";
import HouseHeart from "@/components/icons/house-heart";
import Scissors from "@/components/icons/scissors";
import Stethoscope from "@/components/icons/stethoscope";
import {
  formatCatalogDuration,
  formatCatalogPrice,
} from "@/components/services/catalog";
import type { ServiceCatalogItem } from "@/lib/service-requests-api";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

/** Icono de presentación por categoría; `HeartHandshake` si no hay match. */
const CATEGORY_ICONS: Record<string, IconComponent> = {
  Veterinaria: Stethoscope,
  Peluquería: Scissors,
  Paseo: Footprints,
  Entrenamiento: GraduationCap,
  "Cuidado Temporal": HouseHeart,
};

export interface ProviderServiceItemProps {
  /** Servicio real del catálogo maestro (`services`). */
  service: ServiceCatalogItem;
  /** `_id` del proveedor de la relación `ProviderService`. */
  providerId: string;
}

/**
 * Fila de un servicio del proveedor: nombre, descripción, duración y precio
 * reales, con CTA al flujo existente de solicitud.
 *
 * El CTA conserva el par de IDs de la relación activa
 * (`serviceId` + `providerId`) hacia `/services/request`, exactamente como el
 * resto del catálogo. No usa slugs ni IDs de ejemplo.
 */
export default function ProviderServiceItem({
  service,
  providerId,
}: ProviderServiceItemProps) {
  const Icon = CATEGORY_ICONS[service.category] ?? HeartHandshake;
  const requestHref = `/services/request?serviceId=${service.id}&providerId=${providerId}`;

  return (
    <li className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:gap-4 md:px-2">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-chip bg-chip text-primary-600">
        <Icon aria-hidden="true" className="size-5" />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-control-sm font-bold text-ink">{service.name}</p>
        <p className="text-note text-secondary">{service.description}</p>
        {service.durationMinutes !== undefined ? (
          <p className="text-note text-secondary">
            {formatCatalogDuration(service.durationMinutes)}
          </p>
        ) : null}
      </div>

      {service.price !== undefined ? (
        <p className="shrink-0 whitespace-nowrap text-control-sm font-bold text-primary-500">
          {formatCatalogPrice(service.price)}
        </p>
      ) : null}

      <Link
        href={requestHref}
        aria-label={`Solicitar ${service.name}`}
        className="inline-flex w-fit shrink-0 items-center gap-1 text-note font-bold text-primary-600 transition-colors hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        Solicitar
        <ArrowUpRight aria-hidden="true" className="size-3.5" />
      </Link>
    </li>
  );
}
