"use client";

import { useEffect, useRef, useState } from "react";

import Check from "@/components/icons/check";
import X from "@/components/icons/x";
import Button, { type ButtonState } from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal/Modal";
import { formatRequestHistorySchedule } from "@/lib/request-history";
import {
  MAX_REQUEST_NOTES,
  formatRequestDate,
  formatRequestTime,
  toRequestISODate,
  toScheduledAtISO,
} from "@/lib/request-service";
import {
  ServiceRequestsApiError,
  updateServiceRequest,
  type ServiceRequestDto,
  type UpdateServiceRequestInput,
} from "@/lib/service-requests-api";

/**
 * Operación en curso: activa el `loading` del botón correspondiente y
 * deshabilita el resto, para impedir el doble envío y las operaciones
 * simultáneas sobre la misma solicitud.
 */
type OngoingAction =
  | "confirm"
  | "cancel"
  | "complete"
  | "save-schedule"
  | "clear-schedule"
  | "save-notes"
  | "clear-notes";

const ERROR_BANNER_CLASSES =
  "flex flex-col gap-1 rounded-input border border-accent bg-accent-soft px-3.5 py-2.5 text-note text-accent-strong";

const NOTICE_CLASSES =
  "flex items-start gap-3 rounded-card border border-border bg-chip p-4";

interface ScheduleErrors {
  date?: string;
  time?: string;
}

export interface RequestDetailActionsProps {
  /** Solicitud real del detalle (`GET`/`PATCH /api/service-requests/[id]`). */
  request: ServiceRequestDto;
  /** Notifica un PATCH exitoso con la respuesta real del servidor. */
  onUpdated: (updated: ServiceRequestDto) => void;
  /**
   * Pide al detalle que vuelva a consultar `GET /api/service-requests/[id]`
   * (conflicto de estado: la operación se rechazó por el estado actual).
   */
  onRefreshRequest: () => void;
  /** La solicitud desapareció o dejó de pertenecer al usuario (`404`). */
  onMissing: () => void;
}

/**
 * Acciones del propietario sobre una solicitud (`/requests/[id]`), según el
 * estado actual y el contrato de `PATCH /api/service-requests/[id]`:
 *
 * - `pending`: confirmar, cancelar, editar fecha/hora y notas;
 * - `confirmed`: completar, cancelar y editar notas (la fecha ya no se
 *   modifica);
 * - `completed`/`cancelled`: estados terminales, sin acciones.
 *
 * El payload solo contiene `status`, `scheduledAt` y `notes`. La cancelación
 * pide confirmación en el `Modal` del UI Kit; las validaciones de fecha/hora
 * (ISO local, criterio de `/services/request`) y de notas (trim, máximo
 * `MAX_REQUEST_NOTES`, nunca vacías) se aplican en cliente antes de enviar.
 *
 * Los formularios derivan del valor del servidor (`request`) y solo guardan
 * el borrador del usuario mientras edita: al completar una mutación (éxito o
 * conflicto) el borrador se descarta y los campos vuelven a reflejar el
 * documento real de MongoDB, sin efectos de sincronización.
 */
export default function RequestDetailActions({
  request,
  onUpdated,
  onRefreshRequest,
  onMissing,
}: RequestDetailActionsProps) {
  const [ongoing, setOngoing] = useState<OngoingAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  const [dateDraft, setDateDraft] = useState<string | null>(null);
  const [timeDraft, setTimeDraft] = useState<string | null>(null);
  const [scheduleErrors, setScheduleErrors] = useState<ScheduleErrors>({});

  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);

  const submittingRef = useRef(false);

  /* Valores del servidor: fuente de los formularios cuando no hay borrador. */
  const schedule = formatRequestHistorySchedule(request.scheduledAt);
  const serverDate = request.scheduledAt ? schedule.isoDate : "";
  const serverTime = request.scheduledAt ? schedule.time : "";
  const serverNotes = request.notes ?? "";

  const date = dateDraft ?? serverDate;
  const time = timeDraft ?? serverTime;
  const notes = notesDraft ?? serverNotes;

  /* Descartar el borrador del usuario y volver al estado real del servidor. */
  const resetForms = () => {
    setDateDraft(null);
    setTimeDraft(null);
    setScheduleErrors({});
    setNotesDraft(null);
    setNotesError(null);
  };

  /* Escape cierra la confirmación (mismo patrón que `AddPetModal`), nunca
     mientras la cancelación está en curso. */
  useEffect(() => {
    if (!cancelOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !submittingRef.current
      ) {
        setCancelOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [cancelOpen]);

  /**
   * Ejecutar un `PATCH /api/service-requests/[id]` con una única operación en
   * curso por solicitud. Los errores se muestran tal cual (nunca se simula el
   * éxito) y el detalle se recarga cuando el rechazo depende del estado
   * actual del documento (`400`/`409`, p. ej. cambió en otra pestaña); en ese
   * caso los formularios vuelven al estado real del servidor.
   */
  const runUpdate = async (
    action: OngoingAction,
    updates: UpdateServiceRequestInput,
    successMessage: string
  ) => {
    if (submittingRef.current) return;

    submittingRef.current = true;
    setOngoing(action);
    setActionError(null);
    setNotice(null);

    try {
      const updated = await updateServiceRequest(request.id, updates);

      if (action === "cancel") setCancelOpen(false);
      resetForms();
      onUpdated(updated);
      setNotice(successMessage);
    } catch (cause) {
      setCancelOpen(false);

      if (cause instanceof ServiceRequestsApiError) {
        setActionError(cause.message);

        if (cause.status === 404) {
          onMissing();
        } else if (cause.status === 400 || cause.status === 409) {
          resetForms();
          onRefreshRequest();
        }
      } else {
        setActionError(
          "No pudimos completar la operación. Inténtalo de nuevo."
        );
      }
    } finally {
      submittingRef.current = false;
      setOngoing(null);
    }
  };

  const confirmRequest = () => {
    void runUpdate(
      "confirm",
      { status: "confirmed" },
      "La solicitud quedó confirmada."
    );
  };

  const completeRequest = () => {
    void runUpdate(
      "complete",
      { status: "completed" },
      "La solicitud quedó completada."
    );
  };

  const cancelRequest = () => {
    void runUpdate(
      "cancel",
      { status: "cancelled" },
      "La solicitud fue cancelada."
    );
  };

  const today = toRequestISODate(new Date());
  const busy = ongoing !== null;

  const stateFor = (action: OngoingAction): ButtonState =>
    ongoing === action ? "loading" : busy ? "disabled" : "default";

  const handleDateChange = (value: string) => {
    setDateDraft(value);
    setScheduleErrors((current) => ({ ...current, date: undefined }));
    setNotice(null);
  };

  const handleTimeChange = (value: string) => {
    setTimeDraft(value);
    setScheduleErrors((current) => ({ ...current, time: undefined }));
    setNotice(null);
  };

  const saveSchedule = () => {
    const nextErrors: ScheduleErrors = {};

    if (!formatRequestDate(date)) {
      nextErrors.date = "Selecciona una fecha válida.";
    } else if (date < today) {
      nextErrors.date = "La fecha no puede ser anterior a hoy.";
    }

    if (!formatRequestTime(time)) {
      nextErrors.time = "Selecciona una hora válida.";
    }

    setScheduleErrors(nextErrors);

    if (nextErrors.date || nextErrors.time) return;

    /* Mismo criterio de conversión que `/services/request`: fecha y hora
       locales → ISO 8601 (`toScheduledAtISO`). */
    const scheduledAt = toScheduledAtISO(date, time);

    if (!scheduledAt) {
      setScheduleErrors({
        date: "Selecciona una fecha válida.",
        time: "Selecciona una hora válida.",
      });
      return;
    }

    void runUpdate(
      "save-schedule",
      { scheduledAt },
      "La fecha y la hora quedaron actualizadas."
    );
  };

  const clearSchedule = () => {
    void runUpdate(
      "clear-schedule",
      { scheduledAt: null },
      "La fecha programada fue eliminada."
    );
  };

  const handleNotesChange = (value: string) => {
    setNotesDraft(value);
    setNotesError(null);
    setNotice(null);
  };

  const saveNotes = () => {
    const trimmed = notes.trim();

    /* El contrato PATCH no acepta notas vacías: guardar exige texto; para
       eliminarlas existe «Quitar notas» (`notes: null`). */
    if (trimmed === "") {
      setNotesError(
        "Escribe el contenido de las notas antes de guardar. Para eliminarlas usa «Quitar notas»."
      );
      return;
    }

    void runUpdate(
      "save-notes",
      { notes: trimmed },
      "Las notas quedaron actualizadas."
    );
  };

  const clearNotes = () => {
    void runUpdate("clear-notes", { notes: null }, "Las notas fueron eliminadas.");
  };

  /* Estados terminales: sin acciones de modificación, solo la constatación
     del estado final. */
  if (request.status === "completed" || request.status === "cancelled") {
    const isCompleted = request.status === "completed";

    return (
      <section
        aria-labelledby="request-detail-final-title"
        className="flex min-w-0 items-start gap-3 rounded-card border border-border bg-surface p-5 shadow-card"
      >
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-chip text-primary-600"
        >
          {isCompleted ? (
            <Check className="size-5" />
          ) : (
            <X className="size-5" />
          )}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2
            id="request-detail-final-title"
            className="text-form-title text-ink"
          >
            {isCompleted ? "Solicitud completada" : "Solicitud cancelada"}
          </h2>
          <p className="text-control-sm text-secondary">
            {isCompleted
              ? "El servicio fue realizado. Esta solicitud ya no admite cambios."
              : "Esta solicitud fue cancelada. Ya no admite cambios ni puede reactivarse."}
          </p>
        </div>
      </section>
    );
  }

  return (
    <>
      <section
        aria-labelledby="request-detail-actions-title"
        className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 shadow-card"
      >
        <header className="flex flex-col gap-1">
          <h2
            id="request-detail-actions-title"
            className="text-form-title text-ink"
          >
            Gestionar solicitud
          </h2>
          <p className="text-control-sm text-secondary">
            {request.status === "pending"
              ? "Puedes confirmar o cancelar la solicitud y editar su fecha, hora y notas mientras esté pendiente."
              : "Puedes marcar el servicio como completado, cancelar la solicitud o editar sus notas. La fecha programada ya no puede modificarse."}
          </p>
        </header>

        {actionError ? (
          <div role="alert" className={ERROR_BANNER_CLASSES}>
            <p>{actionError}</p>
          </div>
        ) : null}

        {notice ? (
          <div role="status" className={NOTICE_CLASSES}>
            <Check
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-primary-600"
            />
            <p className="text-note font-bold text-primary-500">{notice}</p>
          </div>
        ) : null}

        <div className="flex flex-col gap-3">
          <h3 className="text-control-sm font-bold text-ink">
            Estado de la solicitud
          </h3>
          <div className="flex flex-wrap gap-3">
            {request.status === "pending" ? (
              <Button
                type="default"
                label="Confirmar solicitud"
                state={stateFor("confirm")}
                onClick={confirmRequest}
              />
            ) : (
              <Button
                type="default"
                label="Marcar como completada"
                state={stateFor("complete")}
                onClick={completeRequest}
              />
            )}

            <Button
              type="delete"
              label="Cancelar solicitud"
              state={stateFor("cancel")}
              onClick={() => setCancelOpen(true)}
            />
          </div>
        </div>

        {request.status === "pending" ? (
          <div className="flex flex-col gap-3 border-t border-border pt-5">
            <h3 className="text-control-sm font-bold text-ink">
              Editar fecha y hora
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Fecha"
                type="date"
                value={date}
                onChange={handleDateChange}
                error={scheduleErrors.date}
                disabled={busy}
              />

              <Input
                label="Hora"
                type="time"
                value={time}
                onChange={handleTimeChange}
                error={scheduleErrors.time}
                disabled={busy}
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                type="secondary"
                label="Guardar fecha y hora"
                state={stateFor("save-schedule")}
                onClick={saveSchedule}
              />

              {request.scheduledAt ? (
                <Button
                  type="terciary"
                  label="Quitar fecha"
                  state={stateFor("clear-schedule")}
                  onClick={clearSchedule}
                />
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 border-t border-border pt-5">
          <h3 className="text-control-sm font-bold text-ink">Editar notas</h3>
          <Input
            label="Notas para el proveedor"
            placeholder="Información útil para el proveedor del servicio."
            value={notes}
            onChange={handleNotesChange}
            error={notesError ?? undefined}
            hint={
              <span aria-live="polite">
                {notes.length} / {MAX_REQUEST_NOTES} caracteres
              </span>
            }
            maxLength={MAX_REQUEST_NOTES}
            textarea
            disabled={busy}
          />
          <div className="flex flex-wrap gap-3">
            <Button
              type="secondary"
              label="Guardar notas"
              state={stateFor("save-notes")}
              onClick={saveNotes}
            />

            {request.notes ? (
              <Button
                type="terciary"
                label="Quitar notas"
                state={stateFor("clear-notes")}
                onClick={clearNotes}
              />
            ) : null}
          </div>
        </div>
      </section>

      {cancelOpen ? (
        <RequestDetailCancelDialog
          loading={ongoing === "cancel"}
          onConfirm={cancelRequest}
          onClose={() => {
            if (submittingRef.current) return;
            setCancelOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

/**
 * Confirmación de cancelación dentro del `Modal` del UI Kit. La cancelación
 * nunca se ejecuta con un click directo: requiere «Sí, cancelar solicitud»
 * (o Escape / «Volver» para desistir).
 */
function RequestDetailCancelDialog({
  loading,
  onConfirm,
  onClose,
}: {
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal labelledBy="cancel-request-dialog-title">
      <div className="my-auto w-full max-w-md overflow-hidden rounded-card bg-surface shadow-float">
        <div className="flex flex-col gap-2 p-6">
          <h2
            id="cancel-request-dialog-title"
            className="text-form-title font-bold text-primary-500"
          >
            ¿Cancelar esta solicitud?
          </h2>
          <p className="text-control-sm text-secondary">
            La solicitud pasará a estado «Cancelada». Esta acción no se puede
            deshacer: la solicitud no podrá reactivarse ni editarse después.
          </p>
        </div>

        <footer className="grid grid-cols-1 gap-4 border-t border-form-border p-6 sm:grid-cols-2">
          <Button
            type="secondary"
            label="Volver"
            state={loading ? "disabled" : "default"}
            onClick={onClose}
            className="w-full justify-center"
          />

          <Button
            type="delete"
            label="Sí, cancelar solicitud"
            state={loading ? "loading" : "default"}
            onClick={onConfirm}
            className="w-full justify-center"
          />
        </footer>
      </div>
    </Modal>
  );
}
