"use client";

import { useState, type FormEventHandler } from "react";

import { useAuthSubmission } from "../useAuthSubmission";

export function useRegisterForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const {
    formError,
    loading,
    clearFormError,
    showFormError,
    submit,
  } = useAuthSubmission();

  const handleFullNameChange = (value: string) => {
    setFullName(value);
    clearFormError();
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    clearFormError();
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    clearFormError();
  };

  const handleConfirmPasswordChange = (value: string) => {
    setConfirmPassword(value);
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

    if (password !== confirmPassword) {
      showFormError("Las contraseñas no coinciden.");
      return;
    }

    if (!accepted) {
      showFormError(
        "Debes aceptar los Términos y Condiciones y la Política de Privacidad."
      );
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
