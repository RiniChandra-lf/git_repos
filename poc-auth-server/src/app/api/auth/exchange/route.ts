import { NextRequest, NextResponse } from "next/server"
import { PrismaClient } from "@prisma/client"
import jwt from "jsonwebtoken"

const prisma = new PrismaClient()

export async function POST(req: NextRequest) {
  const { code } = await req.json()

  const authCode = await prisma.authCode.findFirst({
    where: { 
      code, 
      expiresAt: { gt: new Date() } 
    },
    include: { user: true }
  })

  if (!authCode) {
    return NextResponse.json({ error: "Invalid or expired code" }, { status: 400 })
  }

  await prisma.authCode.delete({ where: { id: authCode.id } })

  const token = jwt.sign(
    {
      userId: authCode.userId,
      email: authCode.user.email,
      name: authCode.user.name,
      role: authCode.user.role,
      exp: Math.floor(Date.now() / 1000) + 60 * 60, // 1h
    },
    process.env.AUTH_SECRET!,
    { algorithm: "HS256" }
  )

  return NextResponse.json({ token })
}