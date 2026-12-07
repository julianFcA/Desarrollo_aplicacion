import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE_NAME } from "@/lib/auth/cookie-name";

/**
 * Capa de UX: redirección optimista según la **presencia** de la cookie.
 *
 * No consulta MongoDB, no llama a `getCurrentUser()` y no valida la sesión:
 * una cookie puede existir y estar vencida o ser falsa. La validación real
 * vive en `app/(app)/layout.tsx` (Server Components) y en `requireUser()`
 * (Route Handlers).
 *
 * La marca `?session=expired` la añade el layout protegido cuando la cookie
 * existe pero no hay sesión válida. Evita un bucle (proxy → /dashboard →
 * layout → /login → proxy → /dashboard) y, de paso, elimina la cookie muerta.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const hasSessionCookie = Boolean(
    request.cookies.get(SESSION_COOKIE_NAME)?.value
  );

  const isAuthRoute = pathname === "/login" || pathname === "/register";

  if (isAuthRoute) {
    if (!hasSessionCookie) return NextResponse.next();

    if (searchParams.get("session") === "expired") {
      const response = NextResponse.next();
      response.cookies.delete(SESSION_COOKIE_NAME);

      return response;
    }

    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!hasSessionCookie) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/my-pets/:path*",
    "/requests/:path*",
    "/services/:path*",
    "/providers/:path*",
    "/login",
    "/register",
  ],
};
