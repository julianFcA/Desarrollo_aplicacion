import Link from "next/link";
import Button from "@/components/ui/Button";
import ChevronRight from "@/components/icons/chevron-right";
import RequestStatus from "@/components/requests/RequestStatus/RequestStatus";
import type { RequestHistoryRow } from "@/lib/request-history";

const COLUMNS = [
  { key: "service", label: "Servicio" },
  { key: "pet", label: "Mascota" },
  { key: "date", label: "Fecha" },
  { key: "time", label: "Hora" },
  { key: "provider", label: "Proveedor" },
  { key: "status", label: "Estado" },
] as const;

export interface RequestHistoryTableProps {
  /** Solicitudes ya filtradas por la tarjeta contenedora. */
  requests: readonly RequestHistoryRow[];
  /** `false` cuando el usuario no tiene ninguna solicitud real. */
  hasAnyRequests: boolean;
}

/**
 * Tabla del historial de solicitudes. En Tablet/Mobile la tabla conserva su
 * composición y se desplaza horizontalmente **dentro** de su contenedor, para
 * no generar overflow en la página (docs/responsive.md).
 *
 * Diferencia el estado vacío real (la cuenta no tiene solicitudes) del vacío
 * por filtros, sin inventar filas ni datos de referencia.
 */
export default function RequestHistoryTable({
  requests,
  hasAnyRequests,
}: RequestHistoryTableProps) {
  return (
    /* `relative`: contiene los elementos visualmente ocultos (`sr-only`) de la
       tabla, que de otro modo escapan del scroll y ensanchan la página. */
    <div className="relative -mx-5 overflow-x-auto px-5 xl:-mx-6 xl:px-6">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <caption className="sr-only">
          Solicitudes de servicio registradas
        </caption>

        <thead>
          <tr className="bg-surface-muted">
            {COLUMNS.map(({ key, label }) => (
              <th
                key={key}
                scope="col"
                className="px-3 py-3 text-note font-bold text-secondary first:rounded-l-input first:pl-4 last:pr-4"
              >
                {label}
              </th>
            ))}
            {/* Columna del indicador de detalle (sin encabezado visible). */}
            <th scope="col" className="px-3 py-3">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-border">
          {requests.length === 0 ? (
            <tr>
              <td
                colSpan={COLUMNS.length + 1}
                className="px-4 py-10 text-center"
              >
                {hasAnyRequests ? (
                  <p className="text-control-sm text-secondary">
                    No se encontraron solicitudes con los filtros
                    seleccionados.
                  </p>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <p className="text-control-sm font-bold text-ink">
                      Aún no tienes solicitudes de servicio
                    </p>
                    <p className="text-note text-secondary">
                      Cuando solicites un servicio, aparecerá aquí con su
                      estado.
                    </p>
                    <Button
                      type="secondary"
                      label="Solicitar un servicio"
                      href="/services/request"
                    />
                  </div>
                )}
              </td>
            </tr>
          ) : (
            requests.map((request) => (
              <RequestRow key={request.id} request={request} />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

interface RequestRowProps {
  request: RequestHistoryRow;
}

function RequestRow({ request }: RequestRowProps) {
  return (
    <tr className="transition-colors hover:bg-surface-muted">
      <th scope="row" className="px-3 py-4 pl-4 text-left text-control-sm font-bold text-ink">
        {request.service}
      </th>
      <td className="px-3 py-4 text-control-sm text-body">{request.pet}</td>
      <td className="px-3 py-4 text-control-sm text-body">{request.date}</td>
      <td className="px-3 py-4 text-control-sm text-body">{request.time}</td>
      <td className="px-3 py-4 text-control-sm text-body">{request.provider}</td>
      <td className="px-3 py-4">
        <RequestStatus status={request.status} />
      </td>
      <td className="px-3 py-4 pr-4 text-right">
        <Link
          href={`/requests/${request.id}`}
          aria-label={`Ver detalle de ${request.service} para ${request.pet}`}
          className="inline-flex size-8 items-center justify-center rounded-full text-secondary transition-colors hover:bg-chip hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </td>
    </tr>
  );
}
