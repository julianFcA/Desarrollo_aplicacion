"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Pet } from "@/lib/pets";
import { fetchPets } from "@/lib/pets-api";

export interface UsePetsResult {
  /** Mascotas activas del usuario autenticado (`GET /api/pets`). */
  pets: Pet[];
  /** `true` solo durante la carga inicial de la página. */
  loading: boolean;
  /** Error de la última carga; `null` si la API respondió correctamente. */
  error: string | null;
  /** Volver a consultar la API (después de crear, editar o eliminar). */
  reload: () => Promise<void>;
}

function toErrorMessage(cause: unknown): string {
  return cause instanceof Error
    ? cause.message
    : "No pudimos cargar tus mascotas. Inténtalo de nuevo.";
}

/**
 * Fuente única de mascotas para las vistas cliente.
 *
 * Lee `GET /api/pets` al montar la vista; la cookie de sesión HTTP-only
 * identifica al propietario en el servidor. `reload` refresca la lista después
 * de cada mutación sin volver a mostrar el estado de carga inicial.
 */
export function usePets(): UsePetsResult {
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const reload = useCallback(async () => {
    try {
      const nextPets = await fetchPets();

      if (!mounted.current) return;

      setPets(nextPets);
      setError(null);
    } catch (cause) {
      if (!mounted.current) return;

      setError(toErrorMessage(cause));
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;

    /* Carga inicial. Los `setState` ocurren después del `await`, nunca en el
       cuerpo síncrono del efecto. */
    const loadInitial = async () => {
      try {
        const nextPets = await fetchPets();

        if (!mounted.current) return;

        setPets(nextPets);
        setError(null);
      } catch (cause) {
        if (!mounted.current) return;

        setError(toErrorMessage(cause));
      } finally {
        if (mounted.current) setLoading(false);
      }
    };

    void loadInitial();

    return () => {
      mounted.current = false;
    };
  }, []);

  return { pets, loading, error, reload };
}
