"use client";

import AuthCard from "@/components/auth/AuthCard/AuthCard";
import AuthDivider from "@/components/auth/AuthDivider/AuthDivider";
import PasswordField from "@/components/auth/PasswordField/PasswordField";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import Input from "@/components/ui/Input";
import Mail from "@/components/icons/mail";
import { useLoginForm } from "./useLoginForm";

/**
 * Formulario de Login (docs/auth-reference §5.2).
 *
 * Validación local de los campos y `POST /api/auth/login`. La sesión llega
 * como cookie HTTP-only; el formulario no guarda usuario, token ni contraseña
 * en el cliente. Tras un `200`, navega a `/dashboard`.
 */
export default function LoginForm() {
  const {
    email,
    password,
    remember,
    errors,
    formError,
    loading,
    setRemember,
    handleEmailChange,
    handlePasswordChange,
    handleSubmit,
  } = useLoginForm();

  return (
    <AuthCard
      title="Iniciar sesión"
      description="Qué bueno tenerte de vuelta. Tu mascota te espera."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={loading || undefined}
        className="flex flex-col gap-5"
      >
        {/* Campos. */}
        <div className="flex flex-col gap-5">
          <Input
            label="Correo electrónico"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={handleEmailChange}
            startIcon={<Mail />}
            placeholder="correo@ejemplo.com"
            error={errors.email}
            required
            maxLength={254}
            disabled={loading}
          />
          <PasswordField
            label="Contraseña"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={handlePasswordChange}
            placeholder="Ingresa tu contraseña"
            error={errors.password}
            required
            disabled={loading}
          />
        </div>

        {/* Recordarme + recuperación de contraseña. */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Checkbox checked={remember} onChange={setRemember} disabled={loading}>
            Recordarme
          </Checkbox>
          {/* ⏳ Ruta de recuperación pendiente de definición. */}
          <a
            href="#"
            className="text-control-sm font-medium text-primary-600 underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            ¿Olvidaste tu contraseña?
          </a>
        </div>

        {/* Error general de autenticación (no revela qué campo falla). */}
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
          label="Ingresar"
          submit
          state={loading ? "loading" : "default"}
          className="w-full"
        />

        <AuthDivider>¿Es tu primera vez aquí?</AuthDivider>

        <Button
          type="secondary"
          label="Crear Cuenta"
          href="/register"
          state={loading ? "disabled" : "default"}
          className="w-full"
        />

        <p className="text-center text-note text-secondary">
          Tus datos seguros, tu mascota en buenas manos.
        </p>
      </form>
    </AuthCard>
  );
}
