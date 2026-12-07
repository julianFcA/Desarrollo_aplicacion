import ProviderServiceItem from "@/components/providers/ProviderServiceItem/ProviderServiceItem";
import type { ServiceCatalogItem } from "@/lib/service-requests-api";

export interface ProviderServicesProps {
  /** `_id` real del proveedor, para conservar el par de IDs en el CTA. */
  providerId: string;
  /** Servicios del proveedor resueltos por `ProviderService` activo. */
  services: readonly ServiceCatalogItem[];
}

/**
 * Card "Servicios ofrecidos": título con contador real y listado vertical de
 * los servicios que el proveedor ofrece mediante una relación activa en
 * `providerServices`.
 *
 * Si el proveedor no tiene servicios activos se muestra un vacío explícito;
 * no se rellena con servicios de ejemplo ni con servicios del catálogo que el
 * proveedor no ofrece.
 */
export default function ProviderServices({
  providerId,
  services,
}: ProviderServicesProps) {
  return (
    <section className="rounded-card-lg border border-border bg-surface p-5 shadow-card xl:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-form-title text-ink">Servicios ofrecidos</h2>
        <span className="text-support text-secondary">
          {services.length} {services.length === 1 ? "servicio" : "servicios"}
        </span>
      </div>

      {services.length === 0 ? (
        <p className="mt-4 text-control-sm text-secondary">
          Este proveedor no tiene servicios activos por ahora.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {services.map((service) => (
            <ProviderServiceItem
              key={service.id}
              service={service}
              providerId={providerId}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
