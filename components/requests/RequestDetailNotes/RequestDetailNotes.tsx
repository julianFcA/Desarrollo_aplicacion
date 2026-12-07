export interface RequestDetailNotesProps {
  /** Notas de la solicitud; `undefined` cuando el usuario no registró ninguna. */
  notes?: string;
}

/**
 * Tarjeta de notas del detalle. El campo es opcional en el modelo: sin notas
 * se muestra un estado vacío explícito, sin inventar contenido.
 */
export default function RequestDetailNotes({ notes }: RequestDetailNotesProps) {
  return (
    <section
      aria-labelledby="request-detail-notes-title"
      className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5 shadow-card"
    >
      <h2
        id="request-detail-notes-title"
        className="text-form-title text-ink"
      >
        Notas
      </h2>

      {notes ? (
        <p className="whitespace-pre-line text-control-sm text-body">
          {notes}
        </p>
      ) : (
        <p className="text-control-sm text-secondary">
          No se registraron notas para esta solicitud.
        </p>
      )}
    </section>
  );
}
