import { NextResponse, type NextRequest } from "next/server";

/**
 * Cheap first-pass auth gate. It only checks whether a session cookie *exists*
 * — validating it needs the database, which isn't available in the edge
 * runtime — so every guarded page still calls `getCurrentUser()` and redirects
 * on its own. The win is that a signed-out visitor gets a real 307 straight to
 * the sign-in page instead of a rendered shell that redirects client-side.
 */
const GUARDED = ["/submit", "/saved", "/settings", "/notifications"];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const isGuarded = GUARDED.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
  if (!isGuarded) return NextResponse.next();

  if (request.cookies.has("sd_session")) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("redirectTo", `${pathname}${search}`);
  return NextResponse.redirect(loginUrl, 307);
}

export const config = {
  matcher: ["/submit/:path*", "/saved/:path*", "/settings/:path*", "/notifications/:path*"],
};
