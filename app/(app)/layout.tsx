import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import AppLayout from "@/components/layout/AppLayout/AppLayout";
import { SESSION_COOKIE_NAME } from "@/lib/auth/cookies";
import { getCurrentUser } from "@/lib/auth/current-user";

/**
 * El área privada es deliberadamente bloqueante: la sesión debe resolverse
 * antes de renderizar `children`, no en streaming, para que ninguna página
 * privada llegue a serializarse sin usuario. Es la vía que indica Next 16
 * para permitir una ruta bloqueante con Cache Components.
 */
export const instant = false;

/**
 * Layout del grupo de rutas de la aplicación autenticada.
 *
 * Es la frontera de seguridad real del área privada: `getCurrentUser()` lee y
 * valida la sesión contra MongoDB antes de renderizar cualquier contenido. Si
 * no hay sesión, redirige a `/login`; `children` (las páginas privadas) nunca
 * llegan a renderizarse ni a serializarse en la respuesta.
 *
 * La lectura usa `connection()` dentro de `getCurrentUser()`, así que el
 * segmento se resuelve en tiempo de request aunque el proyecto tenga
 * `cacheComponents` habilitado. `AppLayout` es un Client Component que usa
 * `usePathname()`, por eso queda dentro de un límite de `Suspense`.
 */
export default async function AuthenticatedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    // Si la cookie existe pero no hay sesión válida, se avisa al proxy para
    // que no vuelva a redirigir a /dashboard y para que la elimine.
    const hasSessionCookie = Boolean(
      (await cookies()).get(SESSION_COOKIE_NAME)?.value
    );

    redirect(hasSessionCookie ? "/login?session=expired" : "/login");
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-surface-muted" />}>
      <AppLayout user={user}>{children}</AppLayout>
    </Suspense>
  );
}
