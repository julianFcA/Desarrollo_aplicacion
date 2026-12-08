"use client";

import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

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

async function readErrorMessage(
  response: Response,
  fallbackMessage: string
): Promise<string> {
  try {
    const body: unknown = await response.json();

    if (
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof body.error === "string"
    ) {
      return body.error;
    }
  } catch {
    return fallbackMessage;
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
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        setFormError(await readErrorMessage(response, fallbackMessage));
        loadingRef.current = false;
        setLoading(false);
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      loadingRef.current = false;
      setLoading(false);
      setFormError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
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
