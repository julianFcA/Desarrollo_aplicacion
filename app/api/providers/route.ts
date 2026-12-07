import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/current-user";
import { findActiveProvidersByServiceId } from "@/lib/repositories/providers";

import { parseObjectId } from "../service-requests/validation";
import { toProviderResponse } from "./serialization";

const MISSING_SERVICE_ID =
  'El parámetro "serviceId" es obligatorio.';
const INVALID_SERVICE_ID =
  'El parámetro "serviceId" debe ser un ObjectId de MongoDB válido (24 caracteres hexadecimales).';

/**
 * `GET /api/providers?serviceId=<ObjectId>`
 *
 * Devuelve los proveedores activos que ofrecen el servicio indicado mediante
 * una relación activa en `providerServices`. La sesión HTTP-only se valida con
 * `requireUser()`.
 *
 * El Route Handler no consulta MongoDB ni duplica la lógica de la relación
 * N:N: delega en `findActiveProvidersByServiceId()`, que exige
 * `providerServices.active`, `Provider.active` y `Service.active`.
 *
 * Si el servicio no existe, está inactivo o no tiene proveedores activos, la
 * respuesta es `200` con `{ providers: [] }`: no se inventa un error distinto
 * para esos casos.
 */
export async function GET(request: Request) {
  const auth = await requireUser();

  if (auth.response) return auth.response;

  const searchParams = new URL(request.url).searchParams;

  const unknownParam = [...searchParams.keys()].find(
    (key) => key !== "serviceId"
  );

  if (unknownParam) {
    return NextResponse.json(
      { error: `El parámetro "${unknownParam}" no está permitido.` },
      { status: 400 }
    );
  }

  const serviceIdValues = searchParams.getAll("serviceId");

  if (serviceIdValues.length === 0) {
    return NextResponse.json(
      { error: MISSING_SERVICE_ID },
      { status: 400 }
    );
  }

  if (serviceIdValues.length > 1) {
    return NextResponse.json(
      { error: 'El parámetro "serviceId" no puede repetirse.' },
      { status: 400 }
    );
  }

  const serviceId = parseObjectId(serviceIdValues[0]);

  if (!serviceId) {
    return NextResponse.json(
      { error: INVALID_SERVICE_ID },
      { status: 400 }
    );
  }

  try {
    const providers = await findActiveProvidersByServiceId(serviceId);

    return NextResponse.json({
      providers: providers.map(toProviderResponse),
    });
  } catch (error) {
    console.error("GET /api/providers", error);

    return NextResponse.json(
      { error: "Error inesperado al obtener los proveedores." },
      { status: 500 }
    );
  }
}
