import { NextResponse } from "next/server";

import { createPet, findPetsByOwnerId } from "@/lib/repositories/pets";

import { requirePetOwner } from "./session";
import { parseNewPet, readJsonBody } from "./validation";

/**
 * `GET /api/pets`
 *
 * Devuelve únicamente las mascotas activas del usuario autenticado. El
 * propietario sale de la sesión HTTP-only; el cliente no lo envía ni puede
 * pedir el listado de otra persona.
 *
 * `NextResponse.json` serializa `ObjectId` (hex) y `Date` (ISO) del documento,
 * así que la respuesta es JSON válido sin exponer tipos del driver.
 */
export async function GET() {
  const auth = await requirePetOwner();

  if (auth.response) return auth.response;

  try {
    const pets = await findPetsByOwnerId(auth.ownerId);

    return NextResponse.json(pets);
  } catch (error) {
    console.error("GET /api/pets", error);

    return NextResponse.json(
      { error: "Error inesperado al obtener las mascotas." },
      { status: 500 }
    );
  }
}

/**
 * `POST /api/pets`
 *
 * Crea una mascota para el usuario autenticado. El body solo contiene los
 * campos propios de la mascota: `ownerId`, `_id`, `active`, `deletedAt`,
 * `createdAt` y `updatedAt` los administra el servidor y se rechazan si llegan.
 */
export async function POST(request: Request) {
  const auth = await requirePetOwner();

  if (auth.response) return auth.response;

  const body = await readJsonBody(request);

  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseNewPet(body.data);

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const pet = await createPet({ ...parsed.data, ownerId: auth.ownerId });

    return NextResponse.json(pet, { status: 201 });
  } catch (error) {
    console.error("POST /api/pets", error);

    return NextResponse.json(
      { error: "Error inesperado al crear la mascota." },
      { status: 500 }
    );
  }
}
