import Mail from "@/components/icons/mail";
import Phone from "@/components/icons/phone";
import type { ProviderCatalogItem } from "@/lib/service-requests-api";

export interface ProviderContactProps {
  provider: ProviderCatalogItem;
}

/**
 * Card "También estamos aquí": teléfono y correo reales del proveedor.
 *
 * Solo se pintan los canales que existen en MongoDB. Las redes sociales del
 * mock se eliminaron porque `Provider` no las declara, y la card completa se
 * omite cuando no hay ningún canal de contacto.
 */
export default function ProviderContact({ provider }: ProviderContactProps) {
  const channelClasses =
    "flex items-center gap-3 py-3 text-control-sm transition-colors hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600";

  if (!provider.phone && !provider.email) return null;

  return (
    <section className="rounded-card-lg border border-border bg-surface p-5 shadow-card">
      <h2 className="text-nav font-bold text-ink">También estamos aquí</h2>
      <p className="mt-1 text-note text-secondary">
        {provider.businessName ?? provider.name}
      </p>

      <ul className="mt-4 divide-y divide-border">
        {provider.phone ? (
          <li>
            <a
              href={`tel:${provider.phone.replace(/\s/g, "")}`}
              className={channelClasses}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-primary-600">
                <Phone aria-hidden="true" className="size-4" />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-note text-secondary">Teléfono</span>
                <span className="font-bold text-primary-500">
                  {provider.phone}
                </span>
              </span>
            </a>
          </li>
        ) : null}

        {provider.email ? (
          <li>
            <a href={`mailto:${provider.email}`} className={channelClasses}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-primary-600">
                <Mail aria-hidden="true" className="size-4" />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-note text-secondary">
                  Correo electrónico
                </span>
                <span className="break-words font-bold text-primary-500">
                  {provider.email}
                </span>
              </span>
            </a>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
