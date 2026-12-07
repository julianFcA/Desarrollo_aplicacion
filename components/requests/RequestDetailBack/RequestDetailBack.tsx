import Link from "next/link";
import ArrowRight from "@/components/icons/arrow-right";

/**
 * Enlace de vuelta al Historial de Solicitudes (patrón del detalle de
 * proveedores: flecha 180° + texto).
 *
 * Server Component: no depende de la solicitud ni de sus relaciones, así que
 * queda visible durante la carga, en el error y en el estado no encontrada.
 */
export default function RequestDetailBack() {
  return (
    <Link
      href="/requests"
      className="inline-flex items-center gap-2 text-note font-bold text-body transition-colors hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
    >
      <ArrowRight
        aria-hidden="true"
        className="size-4 rotate-180 text-primary-600"
      />
      Volver a mis solicitudes
    </Link>
  );
}
