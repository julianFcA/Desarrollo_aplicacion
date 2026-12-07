import { MongoServerError } from "mongodb";
import { NextResponse } from "next/server";

import { hashPassword } from "@/lib/auth/password";
import { toPublicUser } from "@/lib/auth/public-user";
import { createUserSession } from "@/lib/auth/session";
import { createUser, findUserByEmail } from "@/lib/repositories/users";

import { parseRegistration, readJsonBody } from "../validation";

/**
 * El `409` depende del índice único de `users.email` (docs/database.md §12).
 * La consulta previa cubre el caso normal; el índice evita que dos registros
 * simultáneos con el mismo correo creen cuentas duplicadas.
 */
const EMAIL_ALREADY_REGISTERED =
  "Ya existe una cuenta con este correo electrónico.";

function isDuplicateKeyError(error: unknown): boolean {
  return error instanceof MongoServerError && error.code === 11000;
}

/**
 * `POST /api/auth/register`
 *
 * Crea la cuenta, inicia sesión y devuelve el usuario público. El `role` se
 * fuerza a `"owner"` y la contraseña solo existe en texto plano durante esta
 * petición: se convierte en `passwordHash` antes de persistir.
 */
export async function POST(request: Request) {
  const body = await readJsonBody(request);

  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseRegistration(body.data);

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { name, email, password } = parsed.data;

  try {
    const existing = await findUserByEmail(email);

    if (existing) {
      return NextResponse.json(
        { error: EMAIL_ALREADY_REGISTERED },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await createUser({
      name,
      email,
      passwordHash,
      role: "owner",
    });

    await createUserSession({
      userId: user._id,
      userAgent: request.headers.get("user-agent") ?? undefined,
    });

    return NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return NextResponse.json(
        { error: EMAIL_ALREADY_REGISTERED },
        { status: 409 }
      );
    }

    console.error("POST /api/auth/register", error);

    return NextResponse.json(
      { error: "Error inesperado al crear la cuenta." },
      { status: 500 }
    );
  }
}
