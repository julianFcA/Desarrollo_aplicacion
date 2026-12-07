import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth/current-user";
import DashboardHeader from "@/components/dashboard/DashboardHeader/DashboardHeader";
import DashboardHero from "@/components/dashboard/DashboardHero/DashboardHero";
import DashboardStats from "@/components/dashboard/DashboardStats/DashboardStats";
import MyPets from "@/components/dashboard/MyPets/MyPets";
import RecommendedServices from "@/components/dashboard/RecommendedServices/RecommendedServices";
import UpcomingAppointment from "@/components/dashboard/UpcomingAppointment/UpcomingAppointment";

export const metadata: Metadata = {
  title: "Dashboard · PetCare",
};

/**
 * Dashboard de la aplicación autenticada: bienvenida, banner, resumen (KPI) y
 * cuadrícula principal de dos columnas — agenda + servicios recomendados a la
 * izquierda, mascotas a la derecha.
 *
 * Solo composición: cada bloque vive en `components/dashboard/` y el área de
 * contenido la aporta `AppLayout` (`app/(app)/layout.tsx`).
 *
 * El usuario sale de `getCurrentUser()`: `cache()` lo comparte con el layout
 * privado, así que no hay una segunda lectura de la sesión ni otra fuente de
 * identidad. Si no hubiera sesión, el layout ya habría redirigido antes de
 * renderizar esta página; el `null` solo satisface el tipo.
 */
export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) return null;

  return (
    <div className="flex flex-col gap-6 xl:gap-8">
      <DashboardHeader name={user.name} />
      <DashboardHero />
      <DashboardStats />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <UpcomingAppointment />
          <RecommendedServices />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <MyPets />
        </div>
      </div>
    </div>
  );
}
