"use client";

import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/cn";
import CalendarDays from "@/components/icons/calendar-days";
import ChevronRight from "@/components/icons/chevron-right";
import ClipboardList from "@/components/icons/clipboard-list";
import PawPrint from "@/components/icons/paw-print";
import { usePets } from "@/lib/use-pets";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

interface Stat {
  /** Dato que alimenta la tarjeta. */
  key: "pets" | "appointments" | "requests";
  label: string;
  icon: IconComponent;
  color: string;
}

const STATS: readonly Stat[] = [
  {
    key: "pets",
    label: "Mascotas registradas",
    icon: PawPrint,
    color: "bg-chip text-primary-600",
  },
  {
    key: "appointments",
    label: "Próxima cita",
    icon: CalendarDays,
    color: "bg-accent-warm text-accent-strong",
  },
  {
    key: "requests",
    label: "Solicitudes activas",
    icon: ClipboardList,
    color: "bg-blue-soft text-blue-steel",
  },
];

/** Valor no disponible: el dato todavía no tiene fuente de verdad. */
const UNAVAILABLE = "—";

/**
 * Resumen del Dashboard: tres tarjetas con chip de icono, número, etiqueta y
 * chevron, sobre el patrón de tarjeta del design system (blanca, borde
 * `#dce7e3`, radio 16, `--shadow-card`).
 *
 * Solo «Mascotas registradas» tiene datos reales: se lee de `/api/pets` con
 * `usePets` (la sesión HTTP-only identifica al propietario). Las citas y las
 * solicitudes todavía no existen como entidades en la base de datos, así que
 * sus tarjetas muestran un guion en lugar de un número inventado.
 */
export default function DashboardStats() {
  const { pets, loading, error } = usePets();

  const petsValue = error ? UNAVAILABLE : loading ? "…" : pets.length;

  const valueFor = (stat: Stat): string | number =>
    stat.key === "pets" ? petsValue : UNAVAILABLE;

  return (
    <section aria-label="Resumen de tu actividad">
      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {STATS.map((stat) => {
          const { label, icon: Icon, color } = stat;

          return (
            <li key={label}>
              <div className="flex items-center gap-4 rounded-card border border-border bg-surface p-5 shadow-card ">
                <span
                  className={cn(
                    "flex size-12 shrink-0 items-center justify-center rounded-chip bg-chip",
                    color,
                  )}
                >
                  <Icon aria-hidden="true" className="size-6" />
                </span>

                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-price font-bold leading-none text-primary-500">
                    {valueFor(stat)}
                  </span>
                  <span className="text-support text-secondary">{label}</span>
                  {stat.key === "pets" ? null : (
                    <span className="sr-only">
                      Información no disponible todavía
                    </span>
                  )}
                </div>

                <ChevronRight
                  aria-hidden="true"
                  className="ml-auto size-4 shrink-0 text-secondary"
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
