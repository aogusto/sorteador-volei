import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { playerInput } from "@/lib/validacao";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = playerInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  }
  try {
    const player = await prisma.player.update({ where: { id }, data: parsed.data });
    return NextResponse.json(player);
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && (e as { code?: string }).code === "P2025") {
      return NextResponse.json({ error: "Jogador não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ error: "Erro ao processar a requisição" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    await prisma.player.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && (e as { code?: string }).code === "P2025") {
      return NextResponse.json({ error: "Jogador não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ error: "Erro ao processar a requisição" }, { status: 500 });
  }
}
