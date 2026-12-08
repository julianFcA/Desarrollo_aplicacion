"use client";

import { useState, type FormEventHandler } from "react";

import { useAuthSubmission } from "../useAuthSubmission";
import {
  validateRegisterFields,
  type RegisterFieldErrors,
} from "./registerValidation";

export function useRegisterForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<RegisterFieldErrors>({});
  const {
    formError,
    loading,
    clearFormError,
    showFormError,
    submit,
  } = useAuthSubmission();

  const handleFullNameChange = (value: string) => {
    setFullName(value);
    setErrors((current) =>
      current.fullName ? { ...current, fullName: undefined } : current
    );
    clearFormError();
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setErrors((current) =>
      current.email ? { ...current, email: undefined } : current
    );
    clearFormError();
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setErrors((current) => {
      if (!current.password && !current.confirmPassword) return current;
      return {
        ...current,
        password: undefined,
        confirmPassword: undefined,
      };
    });
    clearFormError();
  };

  const handleConfirmPasswordChange = (value: string) => {
    setConfirmPassword(value);
    setErrors((current) =>
      current.confirmPassword
        ? { ...current, confirmPassword: undefined }
        : current
    );
    clearFormError();
  };

  const handleAcceptedChange = (checked: boolean) => {
    setAccepted(checked);
    clearFormError();
  };

  const handleSubmit: FormEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();

    if (loading) return;

    clearFormError();

    const nextErrors = validateRegisterFields({
      fullName,
      email,
      password,
      confirmPassword,
    });
    setErrors(nextErrors);

    if (!accepted) {
      showFormError(
        "Debes aceptar los Términos y Condiciones y la Política de Privacidad."
      );
      return;
    }

    if (
      nextErrors.fullName ||
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword
    ) {
      return;
    }

    void submit(
      "/api/auth/register",
      { name: fullName.trim(), email: email.trim(), password },
      "No se pudo crear la cuenta. Inténtalo de nuevo."
    );
  };

  return {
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
  };
}
