import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ObjectId } from "mongodb";
import { Suspense } from "react";
import ServiceBreadcrumb from "@/components/services/ServiceBreadcrumb/ServiceBreadcrumb";
import ServiceGallery from "@/components/services/ServiceGallery/ServiceGallery";
import ServiceInfo from "@/components/services/ServiceInfo/ServiceInfo";
import ServiceBenefits from "@/components/services/ServiceBenefits/ServiceBenefits";
import ServiceReview from "@/components/services/ServiceReview/ServiceReview";
import ServiceFooter from "@/components/services/ServiceFooter/ServiceFooter";
import { toServiceResponse } from "@/app/api/services/serialization";
import { toProviderResponse } from "@/app/api/providers/serialization";
import { findActiveProvidersByServiceId } from "@/lib/repositories/providers";
import { findActiveServiceById } from "@/lib/repositories/services";
import type {
  ProviderCatalogItem,
  ServiceCatalogItem,
} from "@/lib/service-requests-api";

export const metadata: Metadata = {
  title: "Detalle del servicio · PetCare",
};

interface ServiceDetailPageProps {
  params: Promise<{ serviceId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

/** Mismo criterio que `parseObjectId` (`ObjectId` de 24 hexadecimales). */
const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

function readSingleParam(
  value: string | string[] | undefined
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Detalle de una oferta real (`/services/[serviceId]?providerId=<ObjectId>`).
 *
 * Solo composición: el shell (Aside + Navbar + main) lo aporta `AppLayout`
 * (`app/(app)/layout.tsx`) y cada bloque vive en `components/services/`. El
 * `serviceId` es el ObjectId del catálogo maestro (MongoDB) y el
 * `?providerId` el del proveedor de la oferta que originó la navegación
 * (la card lo transporta siempre): se resuelven con los repositorios
 * existentes (`findActiveServiceById` + `findActiveProvidersByServiceId`, que
 * exige la relación `providerServices` activa) y se serializan con los DTO de
 * las APIs (`toServiceResponse`/`toProviderResponse`).
 *
 * Una combinación inválida —IDs que no son ObjectId, servicio inexistente o
 * inactivo, o un proveedor sin relación activa con el servicio— responde 404
 * (`notFound()`): nunca se muestra una oferta que no corresponde. Sin
 * `?providerId` solo se resuelve el proveedor cuando el servicio tiene
 * exactamente uno activo; con varios, el detalle lista las ofertas disponibles
 * como enlaces y no elige ninguna en silencio.
 *
 * Con Cache Components el shell prerenderizado se envía antes de la
 * comprobación, así que el estado HTTP queda en `200` con la UI not-found en
 * stream y `noindex` (semántica documentada de Next 16 y mismo criterio que
 * `/providers/[id]/direccion`). La ruta es dinámica: los IDs viven en la base
 * de datos, así que no hay `generateStaticParams` y `connection()` fija el
 * acceso como de request-time antes de consultar los repositorios.
 *
 * El `Suspense` es necesario porque `params`/`searchParams` son dinámicos con
 * Cache Components (Next 16): el fallback reproduce la estructura de dos
 * columnas.
 */
export default function ServiceDetailPage({
  params,
  searchParams,
}: ServiceDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className="flex min-h-[520px] flex-col gap-6 xl:gap-8"
        >
          <div className="h-4 w-64 rounded-full bg-border" />
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
            <div className="aspect-video rounded-card-lg border border-border bg-surface" />
            <div className="rounded-card-lg border border-border bg-surface" />
          </div>
        </div>
      }
    >
      <ServiceDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ServiceDetail({
  params,
  searchParams,
}: ServiceDetailPageProps) {
  /* El detalle lee el catálogo de MongoDB en cada request. `connection()`
     detiene el prerender antes de tocar la base (patrón de Cache Components,
     igual que `getCurrentUser()` del layout): los repositorios calculan
     fechas (`new Date()`) que no pueden prerenderizarse y el catálogo solo
     existe en tiempo de request. */
  await connection();

  const { serviceId } = await params;
  const { providerId: requestedProviderId } = await searchParams;

  if (!OBJECT_ID_PATTERN.test(serviceId)) notFound();

  /* Un `?providerId` presente pero inválido no es una oferta: 404. */
  const requestedProvider = readSingleParam(requestedProviderId);
  const requestedProviderObjectId =
    requestedProvider !== undefined
      ? OBJECT_ID_PATTERN.test(requestedProvider)
        ? new ObjectId(requestedProvider)
        : null
      : null;

  if (requestedProvider !== undefined && !requestedProviderObjectId) {
    notFound();
  }

  const objectId = new ObjectId(serviceId);
  const [service, providers] = await Promise.all([
    findActiveServiceById(objectId),
    findActiveProvidersByServiceId(objectId),
  ]);

  if (!service) notFound();

  /* El proveedor de la oferta debe pertenecer a la lista activa del servicio:
     eso valida a la vez que el proveedor está activo y que la relación
     `providerServices` existe y está activa. Sin `?providerId`, solo un
     proveedor único se resuelve de forma determinística. */
  const selectedProvider =
    requestedProviderObjectId !== null
      ? (providers.find((provider) =>
          provider._id.equals(requestedProviderObjectId)
        ) ?? null)
      : providers.length === 1
        ? providers[0]
        : null;

  if (requestedProviderObjectId !== null && !selectedProvider) notFound();

  const otherProviders = selectedProvider
    ? providers.filter(
        (provider) => !provider._id.equals(selectedProvider._id)
      )
    : providers;

  const serviceDto: ServiceCatalogItem = toServiceResponse(service);
  const selectedProviderDto: ProviderCatalogItem | undefined =
    selectedProvider ? toProviderResponse(selectedProvider) : undefined;
  const otherProviderDtos: ProviderCatalogItem[] =
    otherProviders.map(toProviderResponse);

  return (
    <div className="flex min-w-0 flex-col gap-6 xl:gap-8">
      <ServiceBreadcrumb serviceTitle={serviceDto.name} />

      {/* En `xl` la ficha ocupa la columna derecha (filas 1) y los bloques
          informativos se apilan bajo la galería; por debajo de `xl` el orden
          del DOM mantiene el CTA justo después de la galería. */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start">
        <div className="min-w-0 xl:col-start-1 xl:row-start-1">
          <ServiceGallery service={serviceDto} />
        </div>

        <div className="min-w-0 xl:col-start-2 xl:row-start-1">
          <ServiceInfo
            service={serviceDto}
            selectedProvider={selectedProviderDto}
            otherProviders={otherProviderDtos}
          />
        </div>

        <div className="min-w-0 xl:col-start-1 xl:row-start-2">
          <ServiceBenefits />
        </div>

        <div className="min-w-0 xl:col-start-1 xl:row-start-3">
          <ServiceReview />
        </div>
      </div>

      <ServiceFooter />
    </div>
  );
}
