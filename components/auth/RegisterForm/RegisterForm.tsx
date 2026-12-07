"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import AuthCard from "@/components/auth/AuthCard/AuthCard";
import AuthDivider from "@/components/auth/AuthDivider/AuthDivider";
import PasswordField from "@/components/auth/PasswordField/PasswordField";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import Input from "@/components/ui/Input";
import Mail from "@/components/icons/mail";

/**
 * Formulario de Register (docs/auth-reference §6.2).
 *
 * Cuatro campos controlados, visibilidad de las contraseñas y checkbox de
 * aceptación. El submit valida en cliente y llama a `POST /api/auth/register`.
 * La sesión llega como cookie HTTP-only; el formulario no guarda usuario ni
 * token en el cliente. Tras un `201`, navega a `/dashboard`.
 */
export default function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Evita peticiones simultáneas mientras el registro está en progreso.
    if (loading) return;

    setFormError(null);

    if (password !== confirmPassword) {
      setFormError("Las contraseñas no coinciden.");
      return;
    }

    if (!accepted) {
      setFormError(
        "Debes aceptar los Términos y Condiciones y la Política de Privacidad."
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fullName.trim(),
          email: email.trim(),
          password,
        }),
      });

      if (!response.ok) {
        // 400/409/500 devuelven mensajes seguros para el usuario.
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;

        setLoading(false);
        setFormError(
          body?.error ?? "No se pudo crear la cuenta. Inténtalo de nuevo."
        );
        return;
      }

      // Se mantiene el loading hasta que la navegación desmonta la pantalla.
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setLoading(false);
      setFormError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    }
  };

  return (
    <AuthCard
      title="Crear Cuenta"
      description="Empieza a cuidar de quien más quieres."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* Campos, en el orden documentado. */}
        <div className="flex flex-col gap-5">
          <Input
            label="Nombre Completo"
            name="name"
            autoComplete="name"
            value={fullName}
            onChange={(value) => {
              setFullName(value);
              setFormError(null);
            }}
            placeholder="Ingresa tu nombre completo"
            disabled={loading}
          />
          <Input
            label="Correo electrónico"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(value) => {
              setEmail(value);
              setFormError(null);
            }}
            startIcon={<Mail />}
            placeholder="correo@ejemplo.com"
            disabled={loading}
          />
          <PasswordField
            label="Contraseña"
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(value) => {
              setPassword(value);
              setFormError(null);
            }}
            placeholder="Ingresa tu contraseña"
            disabled={loading}
          />
          <PasswordField
            label="Confirmar contraseña"
            name="confirm-password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(value) => {
              setConfirmPassword(value);
              setFormError(null);
            }}
            placeholder="Ingresa tu contraseña"
            disabled={loading}
          />
        </div>

        {/* Aceptación de términos y privacidad. */}
        <Checkbox
          checked={accepted}
          onChange={(checked) => {
            setAccepted(checked);
            setFormError(null);
          }}
          disabled={loading}
        >
          Acepto los{" "}
          {/* ⏳ Rutas de términos y privacidad pendientes de definición. */}
          <a
            href="#"
            className="font-medium text-primary-600 underline underline-offset-2 transition-colors hover:text-primary-500"
          >
            Términos y Condiciones
          </a>{" "}
          y la{" "}
          <a
            href="#"
            className="font-medium text-primary-600 underline underline-offset-2 transition-colors hover:text-primary-500"
          >
            Política de Privacidad
          </a>
          .
        </Checkbox>

        {/* Error general (validación local o mensaje seguro de la API). */}
        {formError ? (
          <p
            role="alert"
            className="rounded-input border border-accent bg-accent-soft px-3.5 py-2.5 text-note text-accent-strong"
          >
            {formError}
          </p>
        ) : null}

        <Button
          type="default"
          label="Crear cuenta"
          submit
          state={loading ? "loading" : "default"}
          className="w-full"
        />

        <AuthDivider>¿Ya tienes una cuenta?</AuthDivider>

        <Button
          type="secondary"
          label="Iniciar sesión"
          href="/login"
          state={loading ? "disabled" : "default"}
          className="w-full"
        />
      </form>
    </AuthCard>
  );
}
