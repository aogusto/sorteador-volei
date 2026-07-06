import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/db";
import { drawInput } from "@/lib/validacao";
import { sortearTimes } from "@/lib/sortear";

export async function GET() {
  const draws = await prisma.draw.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json(draws);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = drawInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  }

  const ids = [...new Set(parsed.data.jogadorIds)];
  const jogadores = await prisma.player.findMany({ where: { id: { in: ids } } });
  if (jogadores.length !== ids.length) {
    return NextResponse.json(
      { error: "Alguns jogadores não existem mais. Atualize a página e tente de novo." },
      { status: 400 },
    );
  }

  let resultado;
  try {
    resultado = sortearTimes(jogadores, parsed.data.tamanhoTime);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erro ao sortear" },
      { status: 400 },
    );
  }

  const draw = await prisma.draw.create({
    data: {
      tamanhoTime: parsed.data.tamanhoTime,
      resultado: resultado as unknown as Prisma.InputJsonValue,
    },
  });
  return NextResponse.json(draw, { status: 201 });
}
