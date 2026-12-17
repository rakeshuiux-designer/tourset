import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isAdminArea = pathname.startsWith("/admin");
  const isAccountArea = pathname.startsWith("/account");
  const isAuthPage = pathname === "/login" || pathname === "/register";

  if ((isAdminArea || isAccountArea) && !session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  if (isAdminArea && session && session.role === "CUSTOMER") {
    return NextResponse.redirect(new URL("/account", request.url));
  }

  if (isAuthPage && session) {
    const target = session.role === "CUSTOMER" ? "/account" : "/admin";
    return NextResponse.redirect(new URL(target, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*", "/login", "/register"],
};
