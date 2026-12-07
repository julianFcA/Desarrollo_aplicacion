import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/cn";
import Check from "@/components/icons/check";
import ClipboardList from "@/components/icons/clipboard-list";
import Clock3 from "@/components/icons/clock-3";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

interface RequestStat {
  title: string;
  value: number;
  description: string;
  icon: IconComponent;
  /** Chip de icono: color semántico del estado (tokens del design system). */
  tone: string;
}

export interface RequestStatsProps {
  /** Total de solicitudes reales del usuario autenticado. */
  total: number;
  /** Solicitudes en estado `pending`. */
  pending: number;
  /** Solicitudes en estado `confirmed`. */
  confirmed: number;
}

/**
 * Tres tarjetas de estadísticas del historial (patrón de tarjeta del design
 * system: blanca, borde `#dce7e3`, radio 16, `--shadow-card`): título, valor,
 * descripción y chip de icono con el color semántico de cada estado.
 *
 * Los valores llegan calculados desde las solicitudes reales cargadas por
 * `RequestsView`; el componente no conoce datos de referencia ni la API.
 */
export default function RequestStats({
  total,
  pending,
  confirmed,
}: RequestStatsProps) {
  const stats: readonly RequestStat[] = [
    {
      title: "Solicitudes Totales",
      value: total,
      description: "Total histórico de solicitudes",
      icon: ClipboardList,
      tone: "bg-chip text-primary-600",
    },
    {
      title: "Pendientes",
      value: pending,
      description: "Esperando al proveedor",
      icon: Clock3,
      tone: "bg-accent-warm text-accent-strong",
    },
    {
      title: "Confirmadas",
      value: confirmed,
      description: "Confirmadas por el proveedor",
      icon: Check,
      tone: "bg-chip text-primary-600",
    },
  ];

  return (
    <section aria-label="Resumen de solicitudes">
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        {stats.map(({ title, value, description, icon: Icon, tone }, index) => (
          <li
            key={title}
            className={cn(
              "flex items-start justify-between gap-4 rounded-card border border-border bg-surface p-5 shadow-card",
              index === 2 && "md:col-span-2 xl:col-span-1"
            )}
          >
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-support font-bold text-ink">{title}</p>
              <span className="text-price font-bold leading-none text-primary-500">
                {value}
              </span>
              <p className="text-note text-secondary">{description}</p>
            </div>

            <span
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-chip",
                tone
              )}
            >
              <Icon aria-hidden="true" className="size-5" />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
