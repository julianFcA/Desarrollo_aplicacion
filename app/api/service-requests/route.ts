import { NextResponse } from "next/server";

import { requireUser, UNAUTHENTICATED_MESSAGE } from "@/lib/auth/current-user";
import {
  createServiceRequest,
  findServiceRequestsByUserId,
  validateServiceRequestTarget,
} from "@/lib/repositories/service-requests";

import { toServiceRequestResponse } from "./serialization";
import {
  parseNewServiceRequest,
  parseObjectId,
  readJsonBody,
} from "./validation";

/**
 * `GET /api/service-requests`
 *
 * Devuelve únicamente las solicitudes del usuario autenticado. El propietario
 * sale de la sesión HTTP-only (`requireUser()`); el cliente no puede pedir las
 * solicitudes de otra cuenta mediante query params, body ni cabeceras.
 *
 * La consulta se delega en `findServiceRequestsByUserId`; el Route Handler no
 * accede a MongoDB directamente. Sin solicitudes se responde `200` con `[]`.
 */
export async function GET() {
  const auth = await requireUser();

  if (auth.response) return auth.response;

  const userId = parseObjectId(auth.user.id);

  if (!userId) {
    console.error(
      "Sesión con un id de usuario que no es un ObjectId válido."
    );

    return NextResponse.json(
      { error: "Error inesperado al procesar la solicitud." },
      { status: 500 }
    );
  }

  try {
    const serviceRequests = await findServiceRequestsByUserId(userId);

    return NextResponse.json(
      serviceRequests.map(toServiceRequestResponse)
    );
  } catch (error) {
    console.error("GET /api/service-requests", error);

    return NextResponse.json(
      { error: "Error inesperado al obtener las solicitudes." },
      { status: 500 }
    );
  }
}

/**
 * `POST /api/service-requests`
 *
 * Crea una solicitud (`status: "pending"`) para el usuario autenticado.
 * El body solo contiene referencias y datos propios de la solicitud: `userId`,
 * `_id`, `status`, `createdAt` y `updatedAt` los administra el servidor y se
 * rechazan si llegan.
 *
 * `userId` sale exclusivamente de la sesión HTTP-only (`requireUser()`), nunca
 * del body. Las reglas de dominio (usuario, mascota propia activa, servicio
 * activo, proveedor activo y relación activa en `providerServices`) se delegan
 * en `validateServiceRequestTarget`; el Route Handler no consulta MongoDB ni
 * duplica esa lógica.
 */
export async function POST(request: Request) {
  const auth = await requireUser();

  if (auth.response) return auth.response;

  const userId = parseObjectId(auth.user.id);

  if (!userId) {
    console.error(
      "Sesión con un id de usuario que no es un ObjectId válido."
    );

    return NextResponse.json(
      { error: "Error inesperado al procesar la solicitud." },
      { status: 500 }
    );
  }

  const body = await readJsonBody(request);

  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseNewServiceRequest(body.data);

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const validation = await validateServiceRequestTarget({
      userId,
      petId: parsed.data.petId,
      serviceId: parsed.data.serviceId,
      providerId: parsed.data.providerId,
    });

    if (!validation.valid) {
      switch (validation.reason) {
        case "user_not_found":
          // La sesión es válida pero el usuario ya no existe: sesión inválida.
          return NextResponse.json(
            { error: UNAUTHENTICATED_MESSAGE },
            { status: 401 }
          );
        case "pet_not_found":
          // Misma respuesta para mascota inexistente, eliminada o de otro
          // usuario: no se revela si el `_id` pertenece a otra cuenta.
          return NextResponse.json(
            { error: "La mascota no existe." },
            { status: 404 }
          );
        case "provider_service_not_available":
          // Conflicto con el catálogo: el par proveedor + servicio no es válido.
          return NextResponse.json(
            { error: "El proveedor no ofrece el servicio seleccionado." },
            { status: 409 }
          );
      }
    }

    const serviceRequest = await createServiceRequest(userId, {
      ...parsed.data,
      status: "pending",
    });

    return NextResponse.json(
      toServiceRequestResponse(serviceRequest),
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/service-requests", error);

    return NextResponse.json(
      { error: "Error inesperado al crear la solicitud." },
      { status: 500 }
    );
  }
}
