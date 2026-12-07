import { formatRequestHistorySchedule } from "@/lib/request-history";

export interface RequestDetailRecordProps {
  /** `id` público de la solicitud (nunca `_id`). */
  id: string;
  /** Fecha de creación en ISO 8601 (la administra el servidor). */
  createdAt: string;
  /** Fecha de última actualización en ISO 8601 (la administra el servidor). */
  updatedAt: string;
}

/** `2 dic 2026 · 20:55` a partir de una fecha ISO del DTO. */
function formatTimestamp(value: string): string {
  const schedule = formatRequestHistorySchedule(value);

  return `${schedule.date} · ${schedule.time}`;
}

/**
 * Tarjeta de registro del detalle: identificador público y las fechas que
 * administra el servidor (`createdAt`/`updatedAt`), formateadas en local.
 */
export default function RequestDetailRecord({
  id,
  createdAt,
  updatedAt,
}: RequestDetailRecordProps) {
  return (
    <section
      aria-labelledby="request-detail-record-title"
      className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5 shadow-card"
    >
      <h2
        id="request-detail-record-title"
        className="text-form-title text-ink"
      >
        Registro
      </h2>

      <dl className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <dt className="text-note text-secondary">Identificador</dt>
          <dd className="break-all text-control-sm font-bold text-body">
            {id}
          </dd>
        </div>

        <div className="flex flex-col gap-1">
          <dt className="text-note text-secondary">Creada</dt>
          <dd className="text-control-sm font-bold text-body">
            {formatTimestamp(createdAt)}
          </dd>
        </div>

        <div className="flex flex-col gap-1">
          <dt className="text-note text-secondary">Última actualización</dt>
          <dd className="text-control-sm font-bold text-body">
            {formatTimestamp(updatedAt)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
