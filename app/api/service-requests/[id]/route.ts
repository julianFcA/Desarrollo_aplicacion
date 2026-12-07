import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/current-user";
import {
  findServiceRequestByIdForUser,
  updateServiceRequestForUser,
} from "@/lib/repositories/service-requests";

import { toServiceRequestResponse } from "../serialization";
import {
  parseObjectId,
  parseServiceRequestUpdate,
  readJsonBody,
  validateServiceRequestUpdateForCurrentState,
} from "../validation";

type ServiceRequestRouteContext = { params: Promise<{ id: string }> };

async function readServiceRequestId(context: ServiceRequestRouteContext) {
  const { id } = await context.params;

  return parseObjectId(id);
}

function invalidIdResponse() {
  return NextResponse.json(
    {
      error:
        "El identificador debe ser un ObjectId de MongoDB válido (24 caracteres hexadecimales).",
    },
    { status: 400 }
  );
}

/**
 * Misma respuesta para una solicitud inexistente o de otro usuario: no se
 * revela si el `_id` pertenece a otra cuenta.
 */
function notFoundResponse() {
  return NextResponse.json(
    { error: "La solicitud no existe." },
    { status: 404 }
  );
}

function serverErrorResponse(operation: string, error: unknown) {
  console.error(operation, error);

  return NextResponse.json(
    { error: "Error inesperado al procesar la solicitud." },
    { status: 500 }
  );
}

/**
 * `GET /api/service-requests/[id]`
 *
 * Devuelve una solicitud del usuario autenticado. El propietario sale de la
 * sesión HTTP-only y la búsqueda se delega en
 * `findServiceRequestByIdForUser`, cuyo filtro incluye `userId`; el Route
 * Handler no accede a MongoDB ni permite consultar solicitudes ajenas.
 */
export async function GET(
  _request: Request,
  context: ServiceRequestRouteContext
) {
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

  const serviceRequestId = await readServiceRequestId(context);

  if (!serviceRequestId) return invalidIdResponse();

  try {
    const serviceRequest = await findServiceRequestByIdForUser(
      userId,
      serviceRequestId
    );

    if (!serviceRequest) return notFoundResponse();

    return NextResponse.json(toServiceRequestResponse(serviceRequest));
  } catch (error) {
    return serverErrorResponse("GET /api/service-requests/[id]", error);
  }
}

/**
 * `PATCH /api/service-requests/[id]`
 *
 * Actualiza `status`, `scheduledAt` y `notes` de una solicitud del usuario
 * autenticado. El Route Handler compone las capas existentes:
 * `parseServiceRequestUpdate` valida la estructura,
 * `validateServiceRequestUpdateForCurrentState` aplica la máquina de estados y
 * `updateServiceRequestForUser` persiste con ownership y no-op.
 *
 * Ninguna escritura ocurre hasta validar sesión, ID, body, existencia y estado
 * actual. Si la solicitud no existe o pertenece a otro usuario se responde el
 * mismo `404`.
 */
export async function PATCH(
  request: Request,
  context: ServiceRequestRouteContext
) {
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

  const serviceRequestId = await readServiceRequestId(context);

  if (!serviceRequestId) return invalidIdResponse();

  const body = await readJsonBody(request);

  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseServiceRequestUpdate(body.data);

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const current = await findServiceRequestByIdForUser(
      userId,
      serviceRequestId
    );

    if (!current) return notFoundResponse();

    const stateValidation = validateServiceRequestUpdateForCurrentState(
      current.status,
      parsed.data
    );

    if (!stateValidation.ok) {
      return NextResponse.json(
        { error: stateValidation.error },
        { status: 400 }
      );
    }

    const updated = await updateServiceRequestForUser(
      userId,
      serviceRequestId,
      stateValidation.data
    );

    if (!updated) return notFoundResponse();

    return NextResponse.json(toServiceRequestResponse(updated));
  } catch (error) {
    return serverErrorResponse("PATCH /api/service-requests/[id]", error);
  }
}
