import { NextResponse } from "next/server";

import {
  deletePetForOwner,
  findPetByIdForOwner,
  updatePetForOwner,
} from "@/lib/repositories/pets";

import { requirePetOwner } from "../session";
import { parseObjectId, parsePetUpdate, readJsonBody } from "../validation";

type PetRouteContext = { params: Promise<{ id: string }> };

async function readPetId(context: PetRouteContext) {
  const { id } = await context.params;

  return parseObjectId(id);
}

function invalidIdResponse() {
  return NextResponse.json(
    { error: 'El identificador debe ser un ObjectId de MongoDB válido (24 caracteres hexadecimales).' },
    { status: 400 }
  );
}

/**
 * Misma respuesta para una mascota inexistente, eliminada o de otro usuario:
 * no se revela si el `_id` pertenece a otra cuenta.
 */
function notFoundResponse() {
  return NextResponse.json({ error: "La mascota no existe." }, { status: 404 });
}

function serverErrorResponse(operation: string, error: unknown) {
  console.error(operation, error);

  return NextResponse.json(
    { error: "Error inesperado al procesar la solicitud." },
    { status: 500 }
  );
}

/**
 * `GET /api/pets/[id]`
 *
 * Busca por `_id`, `ownerId` (sesión) y `active: true`. La consulta la resuelve
 * el repository, no el Route Handler.
 */
export async function GET(_request: Request, context: PetRouteContext) {
  const auth = await requirePetOwner();

  if (auth.response) return auth.response;

  const petId = await readPetId(context);

  if (!petId) return invalidIdResponse();

  try {
    const pet = await findPetByIdForOwner(auth.ownerId, petId);

    if (!pet) return notFoundResponse();

    return NextResponse.json(pet);
  } catch (error) {
    return serverErrorResponse("GET /api/pets/[id]", error);
  }
}

/**
 * `PATCH /api/pets/[id]`
 *
 * Actualiza solo campos propios de una mascota activa del usuario autenticado.
 * El body no puede cambiar `_id`, `ownerId`, `active`, `deletedAt`, `createdAt`
 * ni `updatedAt`: la validación los rechaza y el tipo `PetUpdate` no los
 * incluye.
 */
export async function PATCH(request: Request, context: PetRouteContext) {
  const auth = await requirePetOwner();

  if (auth.response) return auth.response;

  const petId = await readPetId(context);

  if (!petId) return invalidIdResponse();

  const body = await readJsonBody(request);

  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: 400 });
  }

  const parsed = parsePetUpdate(body.data);

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const pet = await updatePetForOwner(auth.ownerId, petId, parsed.data);

    if (!pet) return notFoundResponse();

    return NextResponse.json(pet);
  } catch (error) {
    return serverErrorResponse("PATCH /api/pets/[id]", error);
  }
}

/**
 * `DELETE /api/pets/[id]`
 *
 * Mantiene el soft delete: el documento no se borra, solo pasa a
 * `active: false` con `deletedAt` y `updatedAt` en la misma fecha. El filtro
 * `ownerId` impide desactivar mascotas de otras cuentas.
 */
export async function DELETE(_request: Request, context: PetRouteContext) {
  const auth = await requirePetOwner();

  if (auth.response) return auth.response;

  const petId = await readPetId(context);

  if (!petId) return invalidIdResponse();

  try {
    const deleted = await deletePetForOwner(auth.ownerId, petId);

    if (!deleted) return notFoundResponse();

    return NextResponse.json({ message: "Mascota eliminada." });
  } catch (error) {
    return serverErrorResponse("DELETE /api/pets/[id]", error);
  }
}
