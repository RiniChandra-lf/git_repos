import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt"; // v5 import
import jwt from "jsonwebtoken";

export async function POST(req: NextRequest) {
  const token = await getToken({ req });
  if (!token?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const backendToken = jwt.sign(
    {
      userId: token.id,
      email: token.email,
      role: token.role,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24, // 24h
    },
    process.env.BACKEND_JWT_SECRET!,
    { algorithm: "HS256" }
  );

  return NextResponse.json({ token: backendToken });
}