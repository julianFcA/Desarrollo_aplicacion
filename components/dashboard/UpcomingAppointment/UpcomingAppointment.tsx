import Button from "@/components/ui/Button";
import CalendarDays from "@/components/icons/calendar-days";
import DashboardSectionHeader from "@/components/dashboard/DashboardSectionHeader/DashboardSectionHeader";

/**
 * Próxima cita (columna izquierda del Dashboard): encabezado AGENDA /
 * Próxima cita con enlace "Ver agenda" y el cuerpo de la tarjeta.
 *
 * La agenda todavía no existe como entidad en la base de datos
 * (`docs/database.md`: `ServiceRequest` aún no se implementa), así que el
 * bloque no muestra una cita inventada: presenta un estado vacío que se
 * reemplazará cuando exista la fuente de verdad.
 */
export default function UpcomingAppointment() {
  return (
    <section className="rounded-card-lg border border-border bg-surface p-6 shadow-card">
      <DashboardSectionHeader
        eyebrow="AGENDA"
        title="Próxima cita"
        action={
          <a
            href="#"
            className="mt-1 flex shrink-0 items-center gap-1 text-nav font-bold text-primary-600 transition-colors hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            Ver agenda
          </a>
        }
      />

      <article className="mt-5 flex flex-col items-start gap-4 rounded-card bg-surface-muted p-6">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-emblem bg-chip text-primary-600">
          <CalendarDays aria-hidden="true" className="size-5" />
        </span>

        <div className="flex flex-col gap-1">
          <h3 className="text-form-title text-ink">
            Aún no tienes citas programadas
          </h3>
          <p className="text-support text-secondary">
            Cuando reserves un servicio para tus mascotas, tu próxima cita
            aparecerá aquí.
          </p>
        </div>

        <Button type="secondary" label="Explorar servicios" href="/services" />
      </article>
    </section>
  );
}
