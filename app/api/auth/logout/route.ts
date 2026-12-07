import { NextResponse } from "next/server";

import { destroyCurrentSession } from "@/lib/auth/session";

/**
 * `POST /api/auth/logout`
 *
 * Idempotente: sin cookie no hay error, solo `204`. `destroyCurrentSession`
 * elimina la sesión de MongoDB y borra la cookie con la configuración
 * centralizada de `lib/auth/cookies.ts`.
 */
export async function POST() {
  try {
    await destroyCurrentSession();

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("POST /api/auth/logout", error);

    return NextResponse.json(
      { error: "Error inesperado al cerrar la sesión." },
      { status: 500 }
    );
  }
}
