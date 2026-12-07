import type { Metadata } from "next";
import RequestHistoryHeader from "@/components/requests/RequestHistoryHeader/RequestHistoryHeader";
import RequestsView from "@/components/requests/RequestsView/RequestsView";

export const metadata: Metadata = {
  title: "Historial de Solicitudes · PetCare",
};

/**
 * Historial de Solicitudes de la aplicación autenticada: encabezado de
 * página y vista cliente con estadísticas, filtros, tabla y paginación.
 *
 * Solo composición: cada bloque vive en `components/requests/` y el shell
 * (Aside + Navbar + main) lo aporta `AppLayout` (`app/(app)/layout.tsx`).
 * `RequestsView` consume `GET /api/service-requests` con la sesión HTTP-only.
 */
export default function RequestsPage() {
  return (
    <div className="flex min-w-0 flex-col gap-6 xl:gap-8">
      <RequestHistoryHeader />
      <RequestsView />
    </div>
  );
}
