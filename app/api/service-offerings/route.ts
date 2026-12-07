import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/current-user";
import { findActiveServiceOfferings } from "@/lib/repositories/service-offerings";

import { toServiceOfferingResponse } from "./serialization";

/**
 * `GET /api/service-offerings`
 *
 * Catálogo de ofertas de `/services`: una entrada por relación
 * `providerServices` activa, resuelta con su `Service` y su `Provider`
 * (ambos activos; las relaciones huérfanas no se devuelven). Cada oferta
 * expone el `_id` de la relación como `id`, el DTO del servicio y el
 * subconjunto del proveedor que la UI del catálogo consume
 * (`serialization.ts`). Ninguna información del proveedor se duplica dentro
 * del servicio.
 *
 * `GET /api/services` conserva su contrato original (solo `Service`) para el
 * formulario de solicitudes y el historial; este endpoint no lo reemplaza ni
 * lo vuelve ambiguo. La sesión HTTP-only se valida con `requireUser()`, igual
 * que el resto de endpoints de catálogo.
 */
export async function GET() {
  const auth = await requireUser();

  if (auth.response) return auth.response;

  try {
    const offerings = await findActiveServiceOfferings();

    return NextResponse.json({
      offerings: offerings.map(toServiceOfferingResponse),
    });
  } catch (error) {
    console.error("GET /api/service-offerings", error);

    return NextResponse.json(
      { error: "Error inesperado al obtener el catálogo de ofertas." },
      { status: 500 }
    );
  }
}
