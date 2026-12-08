"use client";

import { useState, type FormEventHandler } from "react";

import {
  validateLoginFields,
  type LoginFieldErrors,
} from "./loginValidation";
import { useAuthSubmission } from "../useAuthSubmission";

export function useLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const {
    formError,
    loading,
    clearFormError,
    submit,
  } = useAuthSubmission();

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setErrors((current) =>
      current.email ? { ...current, email: undefined } : current
    );
    clearFormError();
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setErrors((current) =>
      current.password ? { ...current, password: undefined } : current
    );
    clearFormError();
  };

  const handleRememberChange = (checked: boolean) => {
    setRemember(checked);
    clearFormError();
  };

  const handleSubmit: FormEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();

    if (loading) return;

    const nextErrors = validateLoginFields({ email, password });
    setErrors(nextErrors);
    clearFormError();

    if (nextErrors.email || nextErrors.password) return;

    void submit(
      "/api/auth/login",
      { email: email.trim(), password, remember },
      "No se pudo iniciar sesión. Inténtalo de nuevo."
    );
  };

  return {
    email,
    password,
    remember,
    errors,
    formError,
    loading,
    setRemember: handleRememberChange,
    handleEmailChange,
    handlePasswordChange,
    handleSubmit,
  };
}
