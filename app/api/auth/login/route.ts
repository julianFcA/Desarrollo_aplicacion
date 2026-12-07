import { randomBytes } from "node:crypto";

import { NextResponse } from "next/server";

import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { toPublicUser } from "@/lib/auth/public-user";
import { createUserSession } from "@/lib/auth/session";
import { findUserByEmail } from "@/lib/repositories/users";

import { parseLogin, readJsonBody } from "../validation";

/** Mensaje único para usuario inexistente y contraseña incorrecta. */
const INVALID_CREDENTIALS = "El correo o la contraseña no son correctos.";

/**
 * Hash de referencia para igualar el trabajo cuando el usuario no existe.
 * Se genera una sola vez por proceso (no en cada request) y su contraseña de
 * origen es aleatoria y se descarta, así que no puede iniciar sesión.
 */
let dummyPasswordHash: Promise<string> | null = null;

function getDummyPasswordHash(): Promise<string> {
  dummyPasswordHash ??= hashPassword(randomBytes(32).toString("hex"));

  return dummyPasswordHash;
}

/**
 * `POST /api/auth/login`
 *
 * Verifica las credenciales y siempre emite una sesión nueva (nunca reutiliza
 * una anterior). El token viaja solo en la cookie; la respuesta contiene
 * únicamente el usuario público.
 */
export async function POST(request: Request) {
  const body = await readJsonBody(request);

  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseLogin(body.data);

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { email, password, remember } = parsed.data;

  try {
    const user = await findUserByEmail(email);

    if (!user) {
      // Misma carga de trabajo que una verificación real, sin revelar que la
      // cuenta no existe por el tiempo de respuesta.
      await verifyPassword(password, await getDummyPasswordHash());

      return NextResponse.json(
        { error: INVALID_CREDENTIALS },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, user.passwordHash);

    if (!isValid) {
      return NextResponse.json(
        { error: INVALID_CREDENTIALS },
        { status: 401 }
      );
    }

    await createUserSession({
      userId: user._id,
      remember,
      userAgent: request.headers.get("user-agent") ?? undefined,
    });

    return NextResponse.json({ user: toPublicUser(user) });
  } catch (error) {
    console.error("POST /api/auth/login", error);

    return NextResponse.json(
      { error: "Error inesperado al iniciar sesión." },
      { status: 500 }
    );
  }
}
