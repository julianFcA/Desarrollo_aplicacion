"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export type AuthEndpoint = "/api/auth/login" | "/api/auth/register";

type AuthRequestBody = Record<string, string | boolean>;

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

export function useAuthSubmission() {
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

  return {
    formError,
    loading,
    clearFormError: () => setFormError(null),
    showFormError: (message: string) => setFormError(message),
    submit,
  };
}
