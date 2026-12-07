import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ObjectId } from "mongodb";
import { Suspense } from "react";

import ProviderHeader from "@/components/providers/ProviderHeader/ProviderHeader";
import ProviderOverview from "@/components/providers/ProviderOverview/ProviderOverview";
import ProviderServices from "@/components/providers/ProviderServices/ProviderServices";
import ProviderContact from "@/components/providers/ProviderContact/ProviderContact";
import ProviderLocation from "@/components/providers/ProviderLocation/ProviderLocation";
import ProviderTrustBanner from "@/components/providers/ProviderTrustBanner/ProviderTrustBanner";
import ProviderFooter from "@/components/providers/ProviderFooter/ProviderFooter";
import { toProviderResponse } from "@/app/api/providers/serialization";
import { toServiceResponse } from "@/app/api/services/serialization";
import { findActiveProviderById } from "@/lib/repositories/providers";
import { findActiveServicesByProviderId } from "@/lib/repositories/services";

export const metadata: Metadata = {
  title: "Proveedor · PetCare",
};

interface ProviderDetailPageProps {
  params: Promise<{ providerId: string }>;
}

/** Mismo criterio que `parseObjectId`: `ObjectId` de 24 hexadecimales. */
const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

/**
 * Detalle de un proveedor real (`/providers/[providerId]`).
 *
 * Solo composición: el shell (Aside + Navbar + main) lo aporta `AppLayout`
 * (`app/(app)/layout.tsx`) y cada bloque vive en `components/providers/`. El
 * `providerId` es el `_id` de MongoDB serializado: no hay slugs ni
 * identificadores alternativos.
 *
 * La fuente de verdad es exclusivamente MongoDB: `findActiveProviderById`
 * exige `active: true` y `findActiveServicesByProviderId` resuelve la relación
 * `Provider ← ProviderService → Service` exigiendo las tres condiciones
 * (`providerServices.active`, `Provider.active`, `Service.active`). Un
 * proveedor inexistente o inactivo y un `providerId` que no es ObjectId
 * responden con `notFound()`; nunca se muestran datos de ejemplo ni servicios
 * que el proveedor no ofrece.
 *
 * La ruta es dinámica (sin `generateStaticParams`): los IDs viven en la base
 * de datos, así que `connection()` fija el acceso como de request-time antes
 * de consultar los repositorios. El `Suspense` es necesario porque `params` es
 * dinámico con Cache Components.
 */
export default function ProviderDetailPage({
  params,
}: ProviderDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className="flex min-h-[520px] flex-col gap-6 xl:gap-8"
        >
          <div className="h-4 w-64 rounded-full bg-border" />
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
            <div className="h-96 rounded-card-lg border border-border bg-surface" />
            <div className="h-64 rounded-card-lg border border-border bg-surface" />
          </div>
        </div>
      }
    >
      <ProviderDetail params={params} />
    </Suspense>
  );
}

async function ProviderDetail({ params }: ProviderDetailPageProps) {
  await connection();

  const { providerId } = await params;

  if (!OBJECT_ID_PATTERN.test(providerId)) notFound();

  const objectId = new ObjectId(providerId);
  const provider = await findActiveProviderById(objectId);

  if (!provider) notFound();

  const services = await findActiveServicesByProviderId(objectId);
  const providerDto = toProviderResponse(provider);
  const serviceDtos = services.map(toServiceResponse);

  return (
    <div className="flex min-w-0 flex-col gap-6 xl:gap-8">
      <ProviderHeader />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <ProviderOverview provider={providerDto} />
          <ProviderServices
            providerId={providerDto.id}
            services={serviceDtos}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <ProviderContact provider={providerDto} />
          <ProviderLocation provider={providerDto} />
        </div>
      </div>

      <ProviderTrustBanner />
      <ProviderFooter />
    </div>
  );
}
