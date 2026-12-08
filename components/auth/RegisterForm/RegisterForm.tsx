"use client";

import AuthCard from "@/components/auth/AuthCard/AuthCard";
import AuthDivider from "@/components/auth/AuthDivider/AuthDivider";
import PasswordField from "@/components/auth/PasswordField/PasswordField";
import Button from "@/components/ui/Button";
import Checkbox from "@/components/ui/Checkbox";
import Input from "@/components/ui/Input";
import Mail from "@/components/icons/mail";
import { useRegisterForm } from "./useRegisterForm";

/**
 * Formulario de Register (docs/auth-reference §6.2).
 *
 * Cuatro campos controlados, visibilidad de las contraseñas y checkbox de
 * aceptación. El submit valida en cliente y llama a `POST /api/auth/register`.
 * La sesión llega como cookie HTTP-only; el formulario no guarda usuario ni
 * token en el cliente. Tras un `201`, navega a `/dashboard`.
 */
export default function RegisterForm() {
  const {
    fullName,
    email,
    password,
    confirmPassword,
    accepted,
    errors,
    formError,
    loading,
    handleFullNameChange,
    handleEmailChange,
    handlePasswordChange,
    handleConfirmPasswordChange,
    handleAcceptedChange,
    handleSubmit,
  } = useRegisterForm();

  return (
    <AuthCard
      title="Crear Cuenta"
      description="Empieza a cuidar de quien más quieres."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={loading || undefined}
        className="flex flex-col gap-5"
      >
        {/* Campos, en el orden documentado. */}
        <div className="flex flex-col gap-5">
          <Input
            label="Nombre Completo"
            name="name"
            autoComplete="name"
            value={fullName}
            onChange={handleFullNameChange}
            placeholder="Ingresa tu nombre completo"
            error={errors.fullName}
            required
            maxLength={80}
            disabled={loading}
          />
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
            autoComplete="new-password"
            value={password}
            onChange={handlePasswordChange}
            placeholder="Ingresa tu contraseña"
            error={errors.password}
            required
            maxLength={72}
            disabled={loading}
          />
          <PasswordField
            label="Confirmar contraseña"
            name="confirm-password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={handleConfirmPasswordChange}
            placeholder="Ingresa tu contraseña"
            error={errors.confirmPassword}
            required
            maxLength={72}
            disabled={loading}
          />
        </div>

        {/* Aceptación de términos y privacidad. */}
        <Checkbox
          checked={accepted}
          onChange={handleAcceptedChange}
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
