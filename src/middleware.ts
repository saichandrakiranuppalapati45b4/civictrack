import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "civictrack_session";

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET ||
    "civictrack_fallback_session_secret_min_32_characters_for_dev_mode_only_12345";
  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(COOKIE_NAME)?.value;

  let isValidSession = false;
  if (token) {
    try {
      await jwtVerify(token, getJwtSecret(), {
        algorithms: ["HS256"],
      });
      isValidSession = true;
    } catch {
      isValidSession = false;
    }
  }

  const isAuthPage = pathname.startsWith("/login");
  const isProtectedPage =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/projects") ||
    pathname.startsWith("/vendors") ||
    pathname.startsWith("/tasks") ||
    pathname.startsWith("/progress") ||
    pathname.startsWith("/assets") ||
    pathname.startsWith("/maintenance") ||
    pathname.startsWith("/alerts") ||
    pathname.startsWith("/reports") ||
    pathname.startsWith("/settings");

  // Redirect unauthenticated user trying to access protected UI routes
  if (isProtectedPage && !isValidSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect authenticated user away from login page
  if (isAuthPage && isValidSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/projects/:path*",
    "/vendors/:path*",
    "/tasks/:path*",
    "/progress/:path*",
    "/assets/:path*",
    "/maintenance/:path*",
    "/alerts/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/login",
  ],
};
