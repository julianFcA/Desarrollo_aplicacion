"use client";

import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { apiClient, getHttpErrorDetails } from "@/lib/http-client";

export type AuthEndpoint = "/api/auth/login" | "/api/auth/register";

type AuthRequestBody = Record<string, string | boolean>;

interface AuthSubmissionContextValue {
  formError: string | null;
  loading: boolean;
  clearFormError: () => void;
  showFormError: (message: string) => void;
  submit: (
    endpoint: AuthEndpoint,
    body: AuthRequestBody,
    fallbackMessage: string
  ) => Promise<void>;
}

const AuthSubmissionContext =
  createContext<AuthSubmissionContextValue | null>(null);

function readErrorMessage(error: unknown, fallbackMessage: string): string {
  const { data } = getHttpErrorDetails(error);

  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string"
  ) {
    return data.error;
  }

  return fallbackMessage;
}

export function AuthSubmissionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const loadingRef = useRef(false);

  const submit = async (
    endpoint: AuthEndpoint,
    body: AuthRequestBody,
    fallbackMessage: string
  ) => {
    if (loadingRef.current) return;

    loadingRef.current = true;
    setLoading(true);
    setFormError(null);

    try {
      await apiClient.post(endpoint, body);

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      loadingRef.current = false;
      setLoading(false);
      const { status } = getHttpErrorDetails(error);
      setFormError(
        status === 0
          ? "No se pudo conectar con el servidor. Inténtalo de nuevo."
          : readErrorMessage(error, fallbackMessage)
      );
    }
  };

  const value: AuthSubmissionContextValue = {
    formError,
    loading,
    clearFormError: () => setFormError(null),
    showFormError: (message: string) => setFormError(message),
    submit,
  };

  return (
    <AuthSubmissionContext.Provider value={value}>
      {children}
    </AuthSubmissionContext.Provider>
  );
}

export function useAuthSubmission(): AuthSubmissionContextValue {
  const context = useContext(AuthSubmissionContext);

  if (!context) {
    throw new Error(
      "useAuthSubmission debe usarse dentro de AuthSubmissionProvider."
    );
  }

  return context;
}
