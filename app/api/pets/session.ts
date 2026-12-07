import type { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/current-user";

import { parseObjectId } from "./validation";

/**
 * Resultado de `requirePetOwner()`.
 * Unión discriminada: el llamador comprueba `response` antes de usar `ownerId`.
 */
export type PetOwnerSession =
  | { ownerId: ObjectId; response?: never }
  | { ownerId?: never; response: NextResponse };

/**
 * Resolver el propietario de las mascotas a partir de la sesión HTTP-only.
 *
 * Es el único punto de la API de mascotas que traduce la sesión a un
 * `ownerId`: los Route Handlers nunca leen el propietario del body, del query
 * ni de cabeceras personalizadas. La respuesta 401 la centraliza
 * `requireUser()`.
 *
 * `PublicUser.id` es un string; si la sesión contuviera un identificador que no
 * es un ObjectId, es un estado interno inválido: se responde 500 con el
 * mensaje genérico y no se exponen detalles.
 */
export async function requirePetOwner(): Promise<PetOwnerSession> {
  const auth = await requireUser();

  if (auth.response) return { response: auth.response };

  const ownerId = parseObjectId(auth.user.id);

  if (!ownerId) {
    console.error(
      "Sesión con un id de usuario que no es un ObjectId válido."
    );

    return {
      response: NextResponse.json(
        { error: "Error inesperado al procesar la solicitud." },
        { status: 500 }
      ),
    };
  }

  return { ownerId };
}
