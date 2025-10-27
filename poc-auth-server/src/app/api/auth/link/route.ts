import { NextRequest, NextResponse } from "next/server"
import { getToken } from "next-auth/jwt"
import { PrismaClient } from "@prisma/client"
import { randomBytes } from "crypto"

const prisma = new PrismaClient()

export async function POST(req: NextRequest) {
  const token = await getToken({ req })
  if (!token?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const code = randomBytes(16).toString("hex")
  await prisma.authCode.create({
    data: {
      code,
      userId: token.id,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 min
    },
  })

  return NextResponse.json({ code })
}