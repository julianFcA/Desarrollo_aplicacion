import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/current-user";
import { findActiveServices } from "@/lib/repositories/services";

import { toServiceResponse } from "./serialization";

/**
 * `GET /api/services`
 *
 * Devuelve únicamente los servicios activos del catálogo maestro. La sesión
 * HTTP-only se valida con `requireUser()`; el endpoint no acepta ni utiliza un
 * `userId` del cliente porque el catálogo no pertenece a un usuario concreto.
 *
 * La consulta se delega en `findActiveServices()`; el Route Handler no accede a
 * MongoDB ni devuelve documentos del driver. La respuesta usa el DTO de
 * `serialization.ts` (`id` en lugar de `_id`).
 */
export async function GET() {
  const auth = await requireUser();

  if (auth.response) return auth.response;

  try {
    const services = await findActiveServices();

    return NextResponse.json({
      services: services.map(toServiceResponse),
    });
  } catch (error) {
    console.error("GET /api/services", error);

    return NextResponse.json(
      { error: "Error inesperado al obtener los servicios." },
      { status: 500 }
    );
  }
}
