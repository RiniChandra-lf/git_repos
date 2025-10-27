import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

export async function proxy(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.AUTH_SECRET });

  console.log("Proxy:", {
    path: req.nextUrl.pathname,
    token: !!token,
    userId: token?.id,
    email: token?.email,
  });

  if (!token && req.nextUrl.pathname.startsWith("/dashboard")) {
    console.log("Redirecting to /login: No token");
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};