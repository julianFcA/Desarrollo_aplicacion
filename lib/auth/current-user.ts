import { cache } from "react";
import { cookies } from "next/headers";
import { connection, NextResponse } from "next/server";

import { findSessionByTokenHash } from "@/lib/repositories/sessions";
import { findUserById } from "@/lib/repositories/users";

import { SESSION_COOKIE_NAME } from "./cookies";
import { toPublicUser, type PublicUser } from "./public-user";
import { hashToken } from "./token";

/**
 * Obtener el usuario autenticado de la petición actual.
 *
 * Lee la cookie, hashea el token, busca una sesión vigente (el repositorio ya
 * descarta las vencidas) y proyecta el usuario a `PublicUser`. Devuelve `null`
 * si no hay sesión válida o si el usuario ya no existe.
 *
 * `cache()` deduplica la lectura dentro del mismo request/render: un layout y
 * una página que lo llamen comparten una única consulta a MongoDB.
 *
 * `connection()` detiene el prerender antes de leer la cookie y de consultar
 * la base: con Cache Components, la sesión solo existe en tiempo de request y
 * el repositorio calcula fechas (`new Date()`) que no pueden prerenderizarse.
 */
export const getCurrentUser = cache(async (): Promise<PublicUser | null> => {
  await connection();

  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;

  if (!token) return null;

  const session = await findSessionByTokenHash(hashToken(token));

  if (!session) return null;

  const user = await findUserById(session.userId);

  if (!user) return null;

  return toPublicUser(user);
});

/**
 * Resultado de `requireUser()`.
 * Unión discriminada: el llamador comprueba `response` antes de usar `user`.
 */
export type RequireUserResult =
  | { user: PublicUser; response?: never }
  | { user?: never; response: NextResponse };

export const UNAUTHENTICATED_MESSAGE = "No autenticado.";

/**
 * Exigir un usuario autenticado desde un Route Handler.
 *
 * Centraliza la respuesta 401 para que ningún endpoint invente la suya ni
 * olvide comprobar la sesión:
 *
 * ```ts
 * const auth = await requireUser();
 * if (auth.response) return auth.response;
 * // auth.user es PublicUser
 * ```
 */
export async function requireUser(): Promise<RequireUserResult> {
  const user = await getCurrentUser();

  if (!user) {
    return {
      response: NextResponse.json(
        { error: UNAUTHENTICATED_MESSAGE },
        { status: 401 }
      ),
    };
  }

  return { user };
}
