import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { playerInput } from "@/lib/validacao";

export async function GET() {
  const players = await prisma.player.findMany({ orderBy: { nome: "asc" } });
  return NextResponse.json(players);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = playerInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  }
  const player = await prisma.player.create({ data: parsed.data });
  return NextResponse.json(player, { status: 201 });
}
