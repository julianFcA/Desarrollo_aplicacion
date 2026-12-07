import { Suspense } from "react";
import { redirect } from "next/navigation";

import AuthLayout from "@/components/auth/AuthLayout/AuthLayout";
import AuthBrandPanel from "@/components/auth/AuthBrandPanel/AuthBrandPanel";
import LoginForm from "@/components/auth/LoginForm/LoginForm";
import { getCurrentUser } from "@/lib/auth/current-user";

/**
 * Pantalla de Login (docs/auth-reference §5).
 * La página solo compone la estructura compartida y el formulario.
 *
 * Un usuario con sesión válida no puede permanecer aquí: la comprobación se
 * hace en el servidor con `getCurrentUser()`. Con Cache Components la lectura
 * de `cookies()` debe quedar detrás de un límite de `Suspense`; el fallback es
 * solo el fondo de la pantalla mientras se resuelve la sesión.
 */
export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <LoginPageContent />
    </Suspense>
  );
}

async function LoginPageContent() {
  if (await getCurrentUser()) {
    redirect("/dashboard");
  }

  return (
    <AuthLayout
      panel={
        <AuthBrandPanel
          title="Bienvenido a PetCare"
          description="Encuentra los mejores servicios para tu mascota en un solo lugar."
        />
      }
    >
      <LoginForm />
    </AuthLayout>
  );
}
