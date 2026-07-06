# Sorteador de Duplas (Vôlei de Areia) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App Next.js fullstack para cadastrar jogadores de vôlei de areia (3 habilidades de 1–5) e sortear times equilibrados (duplas ou trios), com deploy simples na Vercel.

**Architecture:** Um único app Next.js (App Router). O front (React client components + Tailwind) consome API routes (`/api/players`) que persistem em Postgres via Prisma. O algoritmo de sorteio é uma função pura em `src/lib/sortear.ts`, rodada no cliente e coberta por testes Vitest.

**Tech Stack:** Next.js 16, React 19, TypeScript 6, Tailwind CSS 4, Prisma 7 (+ `@prisma/adapter-pg`), Postgres (Neon), Zod 4, Vitest 4. Gerenciador: pnpm.

## Global Constraints

- Gerenciador de pacotes: **pnpm** (já instalado, v10). Use `pnpm` em todos os comandos.
- Node 20+.
- Prisma 7: generator `provider = "prisma-client"`, client gerado em `src/generated/prisma`, importado de `@/generated/prisma/client`, instanciado com o adapter `PrismaPg`.
- Todas as notas (`ataque`, `levantamento`, `recepcao`) são **inteiros de 1 a 5**.
- UI e mensagens em **português (pt-BR)**, mobile-first.
- Alias de import: `@/*` → `./src/*`.
- Commits frequentes, um por task no mínimo.

---

### Task 1: Scaffold do app Next.js

**Files:**
- Create: raiz do projeto via `create-next-app` (gera `package.json`, `tsconfig.json`, `next.config.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `.gitignore`, config do Tailwind/ESLint).

**Interfaces:**
- Produces: projeto Next.js rodando, com alias `@/*`, Tailwind e `src/`.

- [ ] **Step 1: Rodar o scaffold**

O diretório já contém `docs/` e `.git/` — o create-next-app aceita isso (não são arquivos conflitantes). Rode na raiz do projeto:

```bash
pnpm create next-app@latest . --ts --app --src-dir --tailwind --eslint --use-pnpm --import-alias "@/*" --yes
```

Se ele reclamar de diretório não-vazio por causa de `docs/`, mova `docs/` temporariamente (`mv docs ../_docs_tmp`), rode o comando, e devolva (`mv ../_docs_tmp docs`).

- [ ] **Step 2: Verificar que o build roda**

Run: `pnpm build`
Expected: build conclui com sucesso ("Compiled successfully" / rota `/` gerada), sem erros.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app (App Router, TS, Tailwind)"
```

---

### Task 2: Algoritmo de sorteio (TDD)

Núcleo da aplicação. Função pura, sem dependências de UI/DB, testada com Vitest.

**Files:**
- Create: `src/lib/rng.ts` (PRNG semeável + embaralhar)
- Create: `src/lib/jogador.ts` (helper `notaGeral` + tipo `JogadorNotas`)
- Create: `src/lib/sortear.ts` (algoritmo)
- Create: `src/lib/sortear.test.ts` (testes)
- Create: `vitest.config.ts`
- Modify: `package.json` (script `test`)

**Interfaces:**
- Produces:
  - `type JogadorNotas = { id: string; nome: string; ataque: number; levantamento: number; recepcao: number }`
  - `function notaGeral(j: { ataque: number; levantamento: number; recepcao: number }): number`
  - `type Rng = () => number`
  - `function mulberry32(seed: number): Rng`
  - `type Time = { jogadores: JogadorNotas[]; somaNota: number; mediaNota: number }`
  - `type ResultadoSorteio = { times: Time[]; reservas: JogadorNotas[]; espalhamento: number }`
  - `function sortearTimes(jogadores: JogadorNotas[], tamanhoTime: number, rng?: Rng): ResultadoSorteio`

- [ ] **Step 1: Instalar Vitest**

```bash
pnpm add -D vitest
```

- [ ] **Step 2: Criar a config do Vitest**

Create `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
```

- [ ] **Step 3: Adicionar o script de teste**

Modify `package.json` — adicione em `"scripts"`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 4: Escrever o teste que falha**

Create `src/lib/sortear.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { sortearTimes, type JogadorNotas } from "./sortear";
import { mulberry32 } from "./rng";

function jogador(id: string, ataque: number, levantamento: number, recepcao: number): JogadorNotas {
  return { id, nome: id, ataque, levantamento, recepcao };
}

// 8 jogadores com notas gerais 5,5,4,4,3,3,2,2 (skills uniformes por jogador).
function grupo8(): JogadorNotas[] {
  return [
    jogador("a", 5, 5, 5),
    jogador("b", 5, 5, 5),
    jogador("c", 4, 4, 4),
    jogador("d", 4, 4, 4),
    jogador("e", 3, 3, 3),
    jogador("f", 3, 3, 3),
    jogador("g", 2, 2, 2),
    jogador("h", 2, 2, 2),
  ];
}

function idsDe(r: { times: { jogadores: JogadorNotas[] }[]; reservas: JogadorNotas[] }): string[] {
  return [...r.times.flatMap((t) => t.jogadores), ...r.reservas].map((j) => j.id).sort();
}

describe("sortearTimes", () => {
  it("forma o número certo de duplas quando divide exato", () => {
    const r = sortearTimes(grupo8(), 2, mulberry32(1));
    expect(r.times).toHaveLength(4);
    expect(r.reservas).toHaveLength(0);
    r.times.forEach((t) => expect(t.jogadores).toHaveLength(2));
  });

  it("gera reserva quando não divide exato (duplas)", () => {
    const sete = grupo8().slice(0, 7);
    const r = sortearTimes(sete, 2, mulberry32(1));
    expect(r.times).toHaveLength(3);
    expect(r.reservas).toHaveLength(1);
  });

  it("forma trios e calcula reservas corretamente", () => {
    const r = sortearTimes(grupo8(), 3, mulberry32(1)); // 8/3 -> 2 times, 2 reservas
    expect(r.times).toHaveLength(2);
    expect(r.reservas).toHaveLength(2);
    r.times.forEach((t) => expect(t.jogadores).toHaveLength(3));
  });

  it("não perde nem duplica jogador", () => {
    const entrada = grupo8();
    const r = sortearTimes(entrada, 2, mulberry32(42));
    expect(idsDe(r)).toEqual(entrada.map((j) => j.id).sort());
  });

  it("erra quando não há jogadores suficientes para um time", () => {
    expect(() => sortearTimes(grupo8().slice(0, 1), 2, mulberry32(1))).toThrow();
  });

  it("equilibra: espalhamento pequeno para um grupo com divisão perfeita", () => {
    // Pareamento ótimo: (5,2),(5,2),(4,3),(4,3) -> somas 7,7,7,7 -> espalhamento 0.
    const r = sortearTimes(grupo8(), 2, mulberry32(7));
    expect(r.espalhamento).toBeLessThanOrEqual(0.5);
  });

  it("é reproduzível com a mesma semente", () => {
    const a = sortearTimes(grupo8(), 2, mulberry32(123));
    const b = sortearTimes(grupo8(), 2, mulberry32(123));
    expect(idsDe(a)).toEqual(idsDe(b));
    expect(a.espalhamento).toEqual(b.espalhamento);
  });
});
```

- [ ] **Step 5: Rodar o teste e ver falhar**

Run: `pnpm test`
Expected: FAIL — módulos `./sortear` e `./rng` não existem ainda.

- [ ] **Step 6: Implementar o RNG**

Create `src/lib/rng.ts`:

```ts
export type Rng = () => number;

/** PRNG semeável (mulberry32). Retorna número em [0, 1). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates usando o rng fornecido; não muta o array original. */
export function embaralhar<T>(arr: readonly T[], rng: Rng): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
```

- [ ] **Step 7: Implementar o helper de domínio**

Create `src/lib/jogador.ts`:

```ts
export interface JogadorNotas {
  id: string;
  nome: string;
  ataque: number;
  levantamento: number;
  recepcao: number;
}

/** Média das 3 habilidades (0–5). */
export function notaGeral(j: { ataque: number; levantamento: number; recepcao: number }): number {
  return (j.ataque + j.levantamento + j.recepcao) / 3;
}
```

- [ ] **Step 8: Implementar o algoritmo**

Create `src/lib/sortear.ts`:

```ts
import { notaGeral, type JogadorNotas } from "./jogador";
import { embaralhar, type Rng } from "./rng";

export type { JogadorNotas };

export interface Time {
  jogadores: JogadorNotas[];
  somaNota: number;
  mediaNota: number;
}

export interface ResultadoSorteio {
  times: Time[];
  reservas: JogadorNotas[];
  espalhamento: number; // maior soma - menor soma (0 = perfeito)
}

const ITER = 2000;
const EPS = 0.34; // ~1/3 de ponto (granularidade da nota geral)

/**
 * Sorteia times de `tamanhoTime` jogadores equilibrados pela soma das notas.
 * Todos os times têm o mesmo tamanho; o resto vira reserva (sorteada).
 * Varia a cada chamada (é um sorteio) mas mantém o equilíbrio.
 */
export function sortearTimes(
  jogadores: JogadorNotas[],
  tamanhoTime: number,
  rng: Rng = Math.random,
): ResultadoSorteio {
  if (tamanhoTime < 2) {
    throw new Error("O tamanho do time deve ser pelo menos 2.");
  }
  const numTimes = Math.floor(jogadores.length / tamanhoTime);
  if (numTimes === 0) {
    throw new Error("Jogadores insuficientes para formar ao menos um time.");
  }
  const qtdJogando = numTimes * tamanhoTime;

  let melhorEspalhamento = Infinity;
  const candidatos: ResultadoSorteio[] = [];

  for (let it = 0; it < ITER; it++) {
    const ordem = embaralhar(jogadores, rng);
    const ativos = ordem.slice(0, qtdJogando);
    const reservas = ordem.slice(qtdJogando);

    const times: Time[] = [];
    for (let t = 0; t < numTimes; t++) {
      const membros = ativos.slice(t * tamanhoTime, (t + 1) * tamanhoTime);
      const somaNota = membros.reduce((s, j) => s + notaGeral(j), 0);
      times.push({ jogadores: membros, somaNota, mediaNota: somaNota / tamanhoTime });
    }

    const somas = times.map((t) => t.somaNota);
    const espalhamento = Math.max(...somas) - Math.min(...somas);
    if (espalhamento < melhorEspalhamento) melhorEspalhamento = espalhamento;
    candidatos.push({ times, reservas, espalhamento });
  }

  const bons = candidatos.filter((c) => c.espalhamento <= melhorEspalhamento + EPS);
  const escolhido = bons[Math.floor(rng() * bons.length)];
  return escolhido;
}
```

- [ ] **Step 9: Rodar os testes e ver passar**

Run: `pnpm test`
Expected: PASS — todos os testes de `sortear.test.ts`.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: algoritmo de sorteio equilibrado com testes"
```

---

### Task 3: Prisma + Postgres + camada de dados

**Files:**
- Create: `prisma/schema.prisma`
- Create: `src/lib/db.ts`
- Create: `.env` (local, não versionado) e `.env.example`
- Modify: `.gitignore` (ignorar client gerado)
- Modify: `package.json` (script `build` com `prisma generate`)

**Interfaces:**
- Produces: `import prisma from "@/lib/db"` — PrismaClient singleton com model `player` (`findMany`, `create`, `update`, `delete`).

- [ ] **Step 1: Instalar Prisma e o adapter**

```bash
pnpm add @prisma/client @prisma/adapter-pg pg
pnpm add -D prisma
```

- [ ] **Step 2: Criar o schema**

Create `prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Player {
  id           String   @id @default(cuid())
  nome         String
  ataque       Int
  levantamento Int
  recepcao     Int
  createdAt    DateTime @default(now())
}
```

- [ ] **Step 3: Criar o banco no Neon e configurar `.env`**

Crie um projeto free em https://neon.tech, copie a connection string (use a **pooled**, com `-pooler` no host).

Create `.env` (não será versionado):

```
DATABASE_URL="postgresql://USUARIO:SENHA@HOST-pooler.REGIAO.aws.neon.tech/DB?sslmode=require"
```

Create `.env.example`:

```
DATABASE_URL="postgresql://user:password@host-pooler.region.aws.neon.tech/dbname?sslmode=require"
```

- [ ] **Step 4: Ignorar o client gerado**

Modify `.gitignore` — adicione ao final:

```
# Prisma generated client
/src/generated/prisma
```

(`.env` já é ignorado pelo `.gitignore` padrão do Next via `.env*`; confirme que `.env` não será commitado.)

- [ ] **Step 5: Gerar o client e rodar a migração**

```bash
pnpm prisma migrate dev --name init
```

Expected: cria `prisma/migrations/*_init/`, aplica no Neon (tabela `Player`) e gera o client em `src/generated/prisma`. A saída termina com algo como "Your database is now in sync with your schema" e "Generated Prisma Client".

- [ ] **Step 6: Criar o singleton do Prisma**

Create `src/lib/db.ts`:

```ts
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
```

- [ ] **Step 7: Ajustar o script de build para a Vercel**

Modify `package.json` — troque o script `build`:

```json
"build": "prisma generate && prisma migrate deploy && next build"
```

- [ ] **Step 8: Verificar que o build roda com o Prisma**

Run: `pnpm build`
Expected: `prisma generate` regenera o client, `prisma migrate deploy` reporta migrações aplicadas (ou "No pending migrations"), e o `next build` conclui sem erros.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: prisma + postgres (model Player) e singleton de conexão"
```

---

### Task 4: Validação (Zod) + API routes CRUD

**Files:**
- Create: `src/lib/validacao.ts` (schema Zod)
- Create: `src/lib/validacao.test.ts` (testes do schema)
- Create: `src/app/api/players/route.ts` (GET, POST)
- Create: `src/app/api/players/[id]/route.ts` (PUT, DELETE)

**Interfaces:**
- Consumes: `prisma` de `@/lib/db`.
- Produces:
  - `const playerInput` (Zod) e `type PlayerInput = { nome: string; ataque: number; levantamento: number; recepcao: number }`
  - Endpoints REST: `GET/POST /api/players`, `PUT/DELETE /api/players/[id]`.

- [ ] **Step 1: Instalar Zod**

```bash
pnpm add zod
```

- [ ] **Step 2: Escrever o teste que falha (validação)**

Create `src/lib/validacao.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { playerInput } from "./validacao";

describe("playerInput", () => {
  it("aceita entrada válida", () => {
    const r = playerInput.safeParse({ nome: "Ana", ataque: 5, levantamento: 3, recepcao: 4 });
    expect(r.success).toBe(true);
  });

  it("rejeita nota fora de 1..5", () => {
    const r = playerInput.safeParse({ nome: "Ana", ataque: 6, levantamento: 3, recepcao: 4 });
    expect(r.success).toBe(false);
  });

  it("rejeita nota não-inteira", () => {
    const r = playerInput.safeParse({ nome: "Ana", ataque: 3.5, levantamento: 3, recepcao: 4 });
    expect(r.success).toBe(false);
  });

  it("rejeita nome vazio", () => {
    const r = playerInput.safeParse({ nome: "  ", ataque: 3, levantamento: 3, recepcao: 4 });
    expect(r.success).toBe(false);
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `pnpm test`
Expected: FAIL — `./validacao` não existe.

- [ ] **Step 4: Implementar o schema**

Create `src/lib/validacao.ts`:

```ts
import { z } from "zod";

const nota = z.number().int().min(1).max(5);

export const playerInput = z.object({
  nome: z.string().trim().min(1, "Nome é obrigatório"),
  ataque: nota,
  levantamento: nota,
  recepcao: nota,
});

export type PlayerInput = z.infer<typeof playerInput>;
```

- [ ] **Step 5: Rodar e ver passar**

Run: `pnpm test`
Expected: PASS — testes de `validacao.test.ts` e `sortear.test.ts`.

- [ ] **Step 6: Implementar GET/POST**

Create `src/app/api/players/route.ts`:

```ts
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
```

- [ ] **Step 7: Implementar PUT/DELETE**

Create `src/app/api/players/[id]/route.ts`:

```ts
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
  } catch {
    return NextResponse.json({ error: "Jogador não encontrado" }, { status: 404 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    await prisma.player.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: "Jogador não encontrado" }, { status: 404 });
  }
}
```

- [ ] **Step 8: Verificar os endpoints manualmente**

Em um terminal: `pnpm dev`. Em outro:

```bash
curl -s -X POST localhost:3000/api/players -H 'content-type: application/json' \
  -d '{"nome":"Ana","ataque":5,"levantamento":3,"recepcao":4}'
curl -s localhost:3000/api/players
curl -s -o /dev/null -w "%{http_code}\n" -X POST localhost:3000/api/players \
  -H 'content-type: application/json' -d '{"nome":"","ataque":9,"levantamento":3,"recepcao":4}'
```

Expected: 1º cria e retorna o jogador com `id`; 2º lista incluindo "Ana"; 3º retorna `400`.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: validação zod + API routes CRUD de jogadores"
```

---

### Task 5: Tela de cadastro de jogadores

**Files:**
- Create: `src/lib/types.ts` (tipo `Player` do client)
- Create: `src/lib/api.ts` (helpers de fetch)
- Create: `src/components/NotaStepper.tsx`
- Create: `src/components/PlayerForm.tsx`
- Create: `src/app/jogadores/page.tsx`
- Modify: `src/app/layout.tsx` (lang pt-BR, título, navegação)

**Interfaces:**
- Consumes: endpoints da Task 4.
- Produces:
  - `interface Player { id: string; nome: string; ataque: number; levantamento: number; recepcao: number; createdAt: string }`
  - `getPlayers()`, `createPlayer(data)`, `updatePlayer(id, data)`, `deletePlayer(id)` de `@/lib/api`.
  - `<NotaStepper label value onChange />`, `<PlayerForm onSubmit initial? submitLabel? />`.

- [ ] **Step 1: Criar o tipo do client**

Create `src/lib/types.ts`:

```ts
export interface Player {
  id: string;
  nome: string;
  ataque: number;
  levantamento: number;
  recepcao: number;
  createdAt: string;
}

export type NovoPlayer = Omit<Player, "id" | "createdAt">;
```

- [ ] **Step 2: Criar os helpers de API**

Create `src/lib/api.ts`:

```ts
import type { Player, NovoPlayer } from "./types";

async function ok<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`Erro ${res.status}`);
  return res.json() as Promise<T>;
}

export function getPlayers(): Promise<Player[]> {
  return fetch("/api/players", { cache: "no-store" }).then((r) => ok<Player[]>(r));
}

export function createPlayer(data: NovoPlayer): Promise<Player> {
  return fetch("/api/players", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  }).then((r) => ok<Player>(r));
}

export function updatePlayer(id: string, data: NovoPlayer): Promise<Player> {
  return fetch(`/api/players/${id}`, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  }).then((r) => ok<Player>(r));
}

export async function deletePlayer(id: string): Promise<void> {
  const res = await fetch(`/api/players/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`Erro ${res.status}`);
}
```

- [ ] **Step 3: Criar o seletor de nota (1–5)**

Create `src/components/NotaStepper.tsx`:

```tsx
"use client";

export function NotaStepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-pressed={value === n}
            className={
              "h-9 w-9 rounded-md text-sm font-semibold transition " +
              (value === n
                ? "bg-sky-600 text-white shadow"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200")
            }
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Criar o formulário de jogador**

Create `src/components/PlayerForm.tsx`:

```tsx
"use client";

import { useState } from "react";
import type { NovoPlayer } from "@/lib/types";
import { NotaStepper } from "./NotaStepper";

export function PlayerForm({
  initial,
  submitLabel = "Adicionar jogador",
  onSubmit,
}: {
  initial?: NovoPlayer;
  submitLabel?: string;
  onSubmit: (data: NovoPlayer) => void | Promise<void>;
}) {
  const [nome, setNome] = useState(initial?.nome ?? "");
  const [ataque, setAtaque] = useState(initial?.ataque ?? 3);
  const [levantamento, setLevantamento] = useState(initial?.levantamento ?? 3);
  const [recepcao, setRecepcao] = useState(initial?.recepcao ?? 3);
  const [salvando, setSalvando] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    setSalvando(true);
    try {
      await onSubmit({ nome: nome.trim(), ataque, levantamento, recepcao });
      if (!initial) {
        setNome("");
        setAtaque(3);
        setLevantamento(3);
        setRecepcao(3);
      }
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <input
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        placeholder="Nome do jogador"
        className="rounded-md border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-sky-500"
      />
      <NotaStepper label="Ataque" value={ataque} onChange={setAtaque} />
      <NotaStepper label="Levantamento" value={levantamento} onChange={setLevantamento} />
      <NotaStepper label="Recepção" value={recepcao} onChange={setRecepcao} />
      <button
        type="submit"
        disabled={salvando || !nome.trim()}
        className="rounded-md bg-sky-600 px-4 py-2 font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
      >
        {salvando ? "Salvando..." : submitLabel}
      </button>
    </form>
  );
}
```

- [ ] **Step 5: Criar a página de jogadores**

Create `src/app/jogadores/page.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import type { Player, NovoPlayer } from "@/lib/types";
import { getPlayers, createPlayer, updatePlayer, deletePlayer } from "@/lib/api";
import { notaGeral } from "@/lib/jogador";
import { PlayerForm } from "@/components/PlayerForm";

export default function JogadoresPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [editando, setEditando] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function recarregar() {
    setPlayers(await getPlayers());
    setCarregando(false);
  }

  useEffect(() => {
    recarregar();
  }, []);

  async function adicionar(data: NovoPlayer) {
    await createPlayer(data);
    await recarregar();
  }

  async function salvarEdicao(id: string, data: NovoPlayer) {
    await updatePlayer(id, data);
    setEditando(null);
    await recarregar();
  }

  async function remover(id: string) {
    await deletePlayer(id);
    await recarregar();
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-slate-900">Jogadores</h1>

      <PlayerForm onSubmit={adicionar} />

      {carregando ? (
        <p className="text-slate-500">Carregando...</p>
      ) : players.length === 0 ? (
        <p className="text-slate-500">Nenhum jogador cadastrado ainda.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {players.map((p) =>
            editando === p.id ? (
              <li key={p.id}>
                <PlayerForm
                  initial={p}
                  submitLabel="Salvar"
                  onSubmit={(data) => salvarEdicao(p.id, data)}
                />
                <button
                  onClick={() => setEditando(null)}
                  className="mt-2 text-sm text-slate-500 hover:underline"
                >
                  Cancelar
                </button>
              </li>
            ) : (
              <li
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{p.nome}</p>
                  <p className="text-sm text-slate-500">
                    Ataque {p.ataque} · Levantamento {p.levantamento} · Recepção {p.recepcao} ·{" "}
                    <span className="font-medium text-slate-700">Nota {notaGeral(p).toFixed(1)}</span>
                  </p>
                </div>
                <div className="flex gap-3 text-sm">
                  <button onClick={() => setEditando(p.id)} className="text-sky-600 hover:underline">
                    Editar
                  </button>
                  <button onClick={() => remover(p.id)} className="text-red-600 hover:underline">
                    Excluir
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Ajustar o layout com navegação**

Modify `src/app/layout.tsx` — substitua o conteúdo pela versão abaixo (mantendo os imports de fonte/`globals.css` que o scaffold gerou; ajuste os nomes das fontes se diferirem):

```tsx
import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sorteador de Duplas",
  description: "Sorteia times equilibrados de vôlei de areia",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <nav className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-2xl gap-6 px-4 py-3">
            <Link href="/" className="font-semibold hover:text-sky-600">
              Sorteio
            </Link>
            <Link href="/jogadores" className="font-semibold hover:text-sky-600">
              Jogadores
            </Link>
          </div>
        </nav>
        <main className="mx-auto max-w-2xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
```

- [ ] **Step 7: Verificar manualmente**

Run: `pnpm dev` → abra `http://localhost:3000/jogadores`.
Expected: adicionar um jogador aparece na lista; editar altera as notas; excluir remove; recarregar a página mantém os dados (persistiu no banco).

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: tela de cadastro/edição de jogadores + navegação"
```

---

### Task 6: Tela principal de sorteio

**Files:**
- Create: `src/components/TimeCard.tsx`
- Create: `src/app/page.tsx` (substitui a home do scaffold)

**Interfaces:**
- Consumes: `getPlayers` de `@/lib/api`, `sortearTimes` de `@/lib/sortear`, `notaGeral` de `@/lib/jogador`.
- Produces: `<TimeCard titulo jogadores mediaNota />`.

- [ ] **Step 1: Criar o card de time**

Create `src/components/TimeCard.tsx`:

```tsx
import type { JogadorNotas } from "@/lib/jogador";
import { notaGeral } from "@/lib/jogador";

export function TimeCard({
  titulo,
  jogadores,
  mediaNota,
}: {
  titulo: string;
  jogadores: JogadorNotas[];
  mediaNota: number;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-bold text-slate-900">{titulo}</h3>
        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700">
          média {mediaNota.toFixed(1)}
        </span>
      </div>
      <ul className="flex flex-col gap-1">
        {jogadores.map((j) => (
          <li key={j.id} className="flex justify-between text-sm text-slate-700">
            <span>{j.nome}</span>
            <span className="text-slate-400">{notaGeral(j).toFixed(1)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 2: Criar a home com presença + sorteio**

Create `src/app/page.tsx` (substitui o conteúdo gerado pelo scaffold):

```tsx
"use client";

import { useEffect, useState } from "react";
import type { Player } from "@/lib/types";
import { getPlayers } from "@/lib/api";
import { sortearTimes, type ResultadoSorteio } from "@/lib/sortear";
import { TimeCard } from "@/components/TimeCard";

export default function HomePage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [presentes, setPresentes] = useState<Set<string>>(new Set());
  const [tamanhoTime, setTamanhoTime] = useState(2);
  const [resultado, setResultado] = useState<ResultadoSorteio | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    getPlayers().then((ps) => {
      setPlayers(ps);
      setPresentes(new Set(ps.map((p) => p.id)));
      setCarregando(false);
    });
  }, []);

  function togglePresente(id: string) {
    setPresentes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function marcarTodos(marcar: boolean) {
    setPresentes(marcar ? new Set(players.map((p) => p.id)) : new Set());
  }

  function sortear() {
    setErro(null);
    const selecionados = players.filter((p) => presentes.has(p.id));
    try {
      setResultado(sortearTimes(selecionados, tamanhoTime));
    } catch (e) {
      setResultado(null);
      setErro(e instanceof Error ? e.message : "Erro ao sortear");
    }
  }

  const qtdPresentes = presentes.size;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-slate-900">Sortear times</h1>

      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-slate-700">Tamanho do time:</span>
        {[
          { v: 2, label: "Duplas" },
          { v: 3, label: "Trios" },
        ].map(({ v, label }) => (
          <button
            key={v}
            onClick={() => setTamanhoTime(v)}
            className={
              "rounded-md px-3 py-1.5 text-sm font-semibold transition " +
              (tamanhoTime === v ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {carregando ? (
        <p className="text-slate-500">Carregando...</p>
      ) : players.length === 0 ? (
        <p className="text-slate-500">
          Cadastre jogadores na aba <span className="font-semibold">Jogadores</span> primeiro.
        </p>
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                Presentes: {qtdPresentes}/{players.length}
              </span>
              <div className="flex gap-3 text-sm">
                <button onClick={() => marcarTodos(true)} className="text-sky-600 hover:underline">
                  Todos
                </button>
                <button onClick={() => marcarTodos(false)} className="text-slate-500 hover:underline">
                  Nenhum
                </button>
              </div>
            </div>
            <ul className="flex flex-col gap-1">
              {players.map((p) => (
                <li key={p.id}>
                  <label className="flex cursor-pointer items-center gap-2 py-1 text-slate-800">
                    <input
                      type="checkbox"
                      checked={presentes.has(p.id)}
                      onChange={() => togglePresente(p.id)}
                      className="h-4 w-4 accent-sky-600"
                    />
                    {p.nome}
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={sortear}
            disabled={qtdPresentes < tamanhoTime}
            className="rounded-md bg-sky-600 px-4 py-3 text-lg font-bold text-white transition hover:bg-sky-700 disabled:opacity-50"
          >
            {resultado ? "Sortear de novo" : "Sortear"}
          </button>

          {erro && <p className="text-red-600">{erro}</p>}

          {resultado && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {resultado.times.map((t, i) => (
                  <TimeCard key={i} titulo={`Time ${i + 1}`} jogadores={t.jogadores} mediaNota={t.mediaNota} />
                ))}
              </div>
              {resultado.reservas.length > 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4">
                  <h3 className="mb-1 font-bold text-slate-700">Reservas (rodízio)</h3>
                  <p className="text-sm text-slate-600">
                    {resultado.reservas.map((r) => r.nome).join(", ")}
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Verificar manualmente**

Run: `pnpm dev` → abra `http://localhost:3000` (com alguns jogadores já cadastrados).
Expected: marcar/desmarcar presentes funciona; alternar Duplas/Trios; "Sortear" mostra os times com médias parecidas e as reservas quando sobra gente; "Sortear de novo" gera arranjo diferente porém equilibrado.

- [ ] **Step 4: Verificar o build de produção**

Run: `pnpm build`
Expected: build conclui sem erros de tipo/lint.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: tela de sorteio (presença, duplas/trios, resultado)"
```

---

### Task 7: README + deploy na Vercel

**Files:**
- Create/Modify: `README.md`

**Interfaces:**
- Produces: instruções de setup local e deploy.

- [ ] **Step 1: Escrever o README**

Create `README.md`:

```markdown
# Sorteador de Duplas — Vôlei de Areia

Cadastre jogadores (ataque, levantamento, recepção — notas de 1 a 5) e sorteie
times equilibrados (duplas ou trios) pelo nível.

## Rodar localmente

1. `pnpm install`
2. Crie um banco Postgres gratuito no [Neon](https://neon.tech) e copie a
   connection string **pooled**.
3. Copie `.env.example` para `.env` e cole a string em `DATABASE_URL`.
4. `pnpm prisma migrate dev` (cria a tabela e gera o client).
5. `pnpm dev` → http://localhost:3000

## Testes

`pnpm test` (algoritmo de sorteio e validação).

## Deploy na Vercel

1. Suba o repositório no GitHub.
2. Em [vercel.com](https://vercel.com), importe o repositório.
3. Em *Settings → Environment Variables*, adicione `DATABASE_URL` com a
   connection string do Neon.
4. Deploy. O script de build roda `prisma generate && prisma migrate deploy`
   automaticamente, aplicando as migrações no banco.
```

- [ ] **Step 2: Verificação final**

Run: `pnpm test && pnpm build`
Expected: testes passam e build conclui sem erros.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "docs: README com setup local e deploy na Vercel"
```

---

## Notas de execução

- As tasks 5 e 6 (UI) valem uma passada pela skill **frontend-design** durante a
  execução, para dar um acabamento visual melhor mantendo a estrutura acima.
- As tasks 3, 4, 5 e 6 exigem `DATABASE_URL` válido (Neon) para as verificações
  que tocam o banco. Configure o `.env` antes de começar a Task 3.
