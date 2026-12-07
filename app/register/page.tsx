import { Suspense } from "react";
import { redirect } from "next/navigation";

import AuthLayout from "@/components/auth/AuthLayout/AuthLayout";
import AuthBrandPanel from "@/components/auth/AuthBrandPanel/AuthBrandPanel";
import RegisterForm from "@/components/auth/RegisterForm/RegisterForm";
import { getCurrentUser } from "@/lib/auth/current-user";

/**
 * Pantalla de Register (docs/auth-reference §6).
 * La página solo compone la estructura compartida y el formulario.
 *
 * Un usuario con sesión válida no puede permanecer aquí: la comprobación se
 * hace en el servidor con `getCurrentUser()`. Con Cache Components la lectura
 * de `cookies()` debe quedar detrás de un límite de `Suspense`; el fallback es
 * solo el fondo de la pantalla mientras se resuelve la sesión.
 */
export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <RegisterPageContent />
    </Suspense>
  );
}

async function RegisterPageContent() {
  if (await getCurrentUser()) {
    redirect("/dashboard");
  }

  return (
    <AuthLayout
      panel={
        <AuthBrandPanel
          title="Únete a PetCare"
          description="Conecta con servicios de confianza y dale a tu mascota el cuidado que merece."
        />
      }
    >
      <RegisterForm />
    </AuthLayout>
  );
}
