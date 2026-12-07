import Link from "next/link";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import MapPin from "@/components/icons/map-pin";
import type { ProviderCatalogItem } from "@/lib/service-requests-api";

export interface ProviderLocationProps {
  provider: ProviderCatalogItem;
}

/**
 * Card "Ven a conocernos": dirección y ciudad reales del proveedor y acceso a
 * su página de dirección (`/providers/[providerId]/direccion`).
 *
 * Se omite por completo si `Provider` no declara dirección ni ciudad: no hay
 * ubicación ficticia que mostrar.
 */
export default function ProviderLocation({ provider }: ProviderLocationProps) {
  const lines = [provider.address, provider.city].filter(
    (line): line is string => Boolean(line)
  );

  if (lines.length === 0) return null;

  return (
    <section className="rounded-card-lg border border-border bg-surface p-5 shadow-card">
      <div className="flex items-center gap-2">
        <MapPin aria-hidden="true" className="size-4 shrink-0 text-primary-600" />
        <h2 className="text-nav font-bold text-ink">Ven a conocernos</h2>
      </div>

      <address className="mt-4 flex flex-col gap-0.5 text-control-sm not-italic text-secondary">
        {lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </address>

      <Link
        href={`/providers/${provider.id}/direccion`}
        className="mt-3 inline-flex items-center gap-1.5 text-note font-bold text-primary-600 transition-colors hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        Cómo llegar
        <ArrowUpRight aria-hidden="true" className="size-3.5" />
      </Link>
    </section>
  );
}
