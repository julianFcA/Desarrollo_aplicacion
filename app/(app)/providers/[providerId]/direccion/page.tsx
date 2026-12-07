import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ObjectId } from "mongodb";
import { Suspense } from "react";

import ProviderAddressHeader from "@/components/providers/ProviderAddressHeader/ProviderAddressHeader";
import ProviderAddressCard from "@/components/providers/ProviderAddressCard/ProviderAddressCard";
import ProviderMap from "@/components/providers/ProviderMap/ProviderMap";
import { toProviderResponse } from "@/app/api/providers/serialization";
import { findActiveProviderById } from "@/lib/repositories/providers";

export const metadata: Metadata = {
  title: "Dirección del proveedor · PetCare",
};

interface ProviderAddressPageProps {
  params: Promise<{ providerId: string }>;
}

/** Mismo criterio que `parseObjectId`: `ObjectId` de 24 hexadecimales. */
const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

/**
 * Dirección de un proveedor real (`/providers/[providerId]/direccion`).
 *
 * Solo composición: el shell (Aside + Navbar + main) lo aporta `AppLayout` y
 * cada bloque vive en `components/providers/`. El `providerId` es el `_id` de
 * MongoDB, igual que en el detalle: no se valida contra slugs ni contra datos
 * de ejemplo.
 *
 * La información mostrada sale únicamente de `Provider` (`address`, `city`,
 * `phone`, `email`). Los bloques sin dato real no se pintan: el mapa y la
 * ficha de contacto se omiten si el proveedor no declara dirección/ciudad o
 * canales de contacto. Un ID inválido, un proveedor inexistente o inactivo
 * responden con `notFound()`.
 */
export default function ProviderAddressPage({
  params,
}: ProviderAddressPageProps) {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className="flex min-h-[520px] flex-col gap-6 xl:gap-8"
        >
          <div className="flex flex-col gap-3">
            <div className="h-3 w-40 rounded-full bg-border" />
            <div className="h-9 w-80 rounded-card bg-border" />
            <div className="h-4 w-full max-w-lg rounded-full bg-border" />
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
            <div className="h-96 rounded-card-lg border border-border bg-surface" />
            <div className="h-96 rounded-card-lg border border-border bg-surface" />
          </div>
        </div>
      }
    >
      <ProviderAddressContent params={params} />
    </Suspense>
  );
}

async function ProviderAddressContent({ params }: ProviderAddressPageProps) {
  await connection();

  const { providerId } = await params;

  if (!OBJECT_ID_PATTERN.test(providerId)) notFound();

  const provider = await findActiveProviderById(new ObjectId(providerId));

  if (!provider) notFound();

  const providerDto = toProviderResponse(provider);

  return (
    <div className="flex min-w-0 flex-col gap-6 xl:gap-8">
      <ProviderAddressHeader />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <ProviderAddressCard provider={providerDto} />
        <ProviderMap provider={providerDto} />
      </div>
    </div>
  );
}
