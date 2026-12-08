"use client";

import { useReducer, type FormEventHandler } from "react";

import {
  validateLoginFields,
  type LoginFieldErrors,
} from "./loginValidation";
import { useAuthSubmission } from "../useAuthSubmission";

interface LoginFormState {
  email: string;
  password: string;
  remember: boolean;
  errors: LoginFieldErrors;
}

type LoginFormAction =
  | { type: "email-changed"; value: string }
  | { type: "password-changed"; value: string }
  | { type: "remember-changed"; value: boolean }
  | { type: "errors-changed"; errors: LoginFieldErrors };

const INITIAL_LOGIN_FORM_STATE: LoginFormState = {
  email: "",
  password: "",
  remember: false,
  errors: {},
};

function loginFormReducer(
  state: LoginFormState,
  action: LoginFormAction
): LoginFormState {
  switch (action.type) {
    case "email-changed":
      return {
        ...state,
        email: action.value,
        errors: state.errors.email
          ? { ...state.errors, email: undefined }
          : state.errors,
      };
    case "password-changed":
      return {
        ...state,
        password: action.value,
        errors: state.errors.password
          ? { ...state.errors, password: undefined }
          : state.errors,
      };
    case "remember-changed":
      return { ...state, remember: action.value };
    case "errors-changed":
      return { ...state, errors: action.errors };
  }
}

export function useLoginForm() {
  const [state, dispatch] = useReducer(
    loginFormReducer,
    INITIAL_LOGIN_FORM_STATE
  );
  const {
    formError,
    loading,
    clearFormError,
    submit,
  } = useAuthSubmission();

  const handleEmailChange = (value: string) => {
    dispatch({ type: "email-changed", value });
    clearFormError();
  };

  const handlePasswordChange = (value: string) => {
    dispatch({ type: "password-changed", value });
    clearFormError();
  };

  const handleRememberChange = (checked: boolean) => {
    dispatch({ type: "remember-changed", value: checked });
    clearFormError();
  };

  const handleSubmit: FormEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();

    if (loading) return;

    const nextErrors = validateLoginFields({
      email: state.email,
      password: state.password,
    });
    dispatch({ type: "errors-changed", errors: nextErrors });
    clearFormError();

    if (nextErrors.email || nextErrors.password) return;

    void submit(
      "/api/auth/login",
      {
        email: state.email.trim(),
        password: state.password,
        remember: state.remember,
      },
      "No se pudo iniciar sesión. Inténtalo de nuevo."
    );
  };

  return {
    email: state.email,
    password: state.password,
    remember: state.remember,
    errors: state.errors,
    formError,
    loading,
    setRemember: handleRememberChange,
    handleEmailChange,
    handlePasswordChange,
    handleSubmit,
  };
}
