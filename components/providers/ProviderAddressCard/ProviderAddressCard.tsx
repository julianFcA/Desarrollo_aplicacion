import type { ComponentType, ReactNode, SVGProps } from "react";
import HeartHandshake from "@/components/icons/heart-handshake";
import HouseHeart from "@/components/icons/house-heart";
import Mail from "@/components/icons/mail";
import MapPin from "@/components/icons/map-pin";
import Phone from "@/components/icons/phone";
import type { ProviderCatalogItem } from "@/lib/service-requests-api";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

interface ContactRowProps {
  icon: IconComponent;
  label: string;
  children: ReactNode;
}

/** Fila del bloque de contacto: chip de icono + etiqueta pequeña + valor. */
function ContactRow({ icon: Icon, label, children }: ContactRowProps) {
  return (
    <div className="flex gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-emblem bg-chip text-primary-600">
        <Icon aria-hidden="true" className="size-4.5" />
      </span>

      <div className="flex min-w-0 flex-col gap-0.5">
        <dt className="text-note text-secondary">{label}</dt>
        <dd className="flex min-w-0 flex-col gap-0.5 text-control-sm text-body">
          {children}
        </dd>
      </div>
    </div>
  );
}

export interface ProviderAddressCardProps {
  provider: ProviderCatalogItem;
}

/**
 * Card "Información del proveedor" de la página de dirección: identidad
 * (nombre comercial y razón social) y datos de contacto reales de MongoDB.
 *
 * Las filas se pintan solo cuando el campo existe (`address`, `city`,
 * `phone`, `email`). Se eliminaron categoría, verificación, lema y horarios
 * porque `Provider` no los declara.
 */
export default function ProviderAddressCard({
  provider,
}: ProviderAddressCardProps) {
  const displayName = provider.businessName ?? provider.name;
  const showLegalName =
    provider.businessName !== undefined &&
    provider.businessName !== provider.name;
  const hasContact =
    provider.address !== undefined ||
    provider.city !== undefined ||
    provider.phone !== undefined ||
    provider.email !== undefined;

  return (
    <section
      aria-labelledby="provider-address-title"
      className="flex min-w-0 flex-col gap-5 rounded-card-lg border border-border bg-surface p-5 shadow-card xl:p-6"
    >
      <div className="flex flex-col gap-3">
        <span className="flex size-10 items-center justify-center rounded-emblem bg-chip text-primary-600">
          <HeartHandshake aria-hidden="true" className="size-5" />
        </span>

        <h2
          id="provider-address-title"
          className="text-service-name font-bold text-primary-500"
        >
          {displayName}
        </h2>

        {showLegalName ? (
          <p className="text-support text-secondary">{provider.name}</p>
        ) : null}
      </div>

      {hasContact ? (
        <dl className="flex flex-col gap-4 border-t border-border pt-5">
          {provider.address ? (
            <ContactRow icon={MapPin} label="Dirección completa">
              <span className="font-bold">{provider.address}</span>
            </ContactRow>
          ) : null}

          {provider.city ? (
            <ContactRow icon={HouseHeart} label="Ciudad">
              <span className="font-bold">{provider.city}</span>
            </ContactRow>
          ) : null}

          {provider.phone ? (
            <ContactRow icon={Phone} label="Teléfono">
              <a
                href={`tel:${provider.phone.replace(/\s/g, "")}`}
                className="w-fit font-bold transition-colors hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                {provider.phone}
              </a>
            </ContactRow>
          ) : null}

          {provider.email ? (
            <ContactRow icon={Mail} label="Correo electrónico">
              <a
                href={`mailto:${provider.email}`}
                className="w-fit break-words font-bold transition-colors hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                {provider.email}
              </a>
            </ContactRow>
          ) : null}
        </dl>
      ) : null}
    </section>
  );
}
