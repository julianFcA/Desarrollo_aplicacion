import type { Metadata } from "next";
import { Suspense } from "react";
import RequestDetailBack from "@/components/requests/RequestDetailBack/RequestDetailBack";
import RequestDetailView from "@/components/requests/RequestDetailView/RequestDetailView";

export const metadata: Metadata = {
  title: "Detalle de la solicitud · PetCare",
};

interface RequestDetailPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Detalle de una solicitud (`/requests/[id]`).
 *
 * Solo composición: el enlace de vuelta al historial y la vista cliente que
 * consume `GET /api/service-requests/[id]` con la sesión HTTP-only. El shell
 * (Aside + Navbar + main) lo aporta `AppLayout` (`app/(app)/layout.tsx`).
 *
 * El `Suspense` es necesario porque `params` es dinámico con Cache Components
 * (Next 16); el fallback reproduce el arranque de la vista.
 */
export default function RequestDetailPage({ params }: RequestDetailPageProps) {
  return (
    <div className="flex min-w-0 flex-col gap-6 xl:gap-8">
      <RequestDetailBack />

      <Suspense
        fallback={
          <div aria-hidden="true" className="flex flex-col gap-6">
            <div className="h-4 w-64 rounded-full bg-border" />
            <div className="h-24 rounded-card border border-border bg-surface" />
          </div>
        }
      >
        <RequestDetailContent params={params} />
      </Suspense>
    </div>
  );
}

async function RequestDetailContent({ params }: RequestDetailPageProps) {
  const { id } = await params;

  return <RequestDetailView id={id} />;
}
