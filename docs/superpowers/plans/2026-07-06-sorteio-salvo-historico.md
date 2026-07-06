# Sorteio salvo + histórico do dia — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Persistir o sorteio no servidor (log/histórico), compartilhado entre todos, com atualização via polling de 5s.

**Architecture:** Novo model Prisma `Draw` guarda cada sorteio como snapshot JSON. O sorteio passa a rodar no servidor (`POST /api/draws` chama a função pura `sortearTimes`). A home carrega o último sorteio salvo, sorteia via API, lista o histórico do dia e faz polling de 5s para refletir sorteios de outras pessoas.

**Tech Stack:** Next.js 16, Prisma 7 (campo `Json`), Zod 4, React 19, Vitest 4, pnpm.

## Global Constraints

- pnpm; Prisma 7 (generator `prisma-client`, client em `src/generated/prisma`, import `@/generated/prisma/client`).
- `DATABASE_URL` deve apontar para um **Postgres de dev local** durante a implementação: `prisma migrate dev` cria um *shadow database* temporário, o que o endpoint *pooled* do Neon não aceita bem. (O controller cuida de subir o DB local e restaurar o `.env` do Neon depois.)
- O sorteio roda no **servidor** usando `sortearTimes` de `@/lib/sortear` (função pura, já testada — NÃO alterar).
- `resultado` é salvo como **snapshot JSON** (nomes + notas no momento do sorteio).
- Tempo real = **polling 5s** (sem WebSocket — não roda em serverless na Vercel). Pausa quando a aba está oculta.
- UI em pt-BR. Notas inteiras 1–5 (inalterado).
- Não alterar a lógica/os testes de `sortearTimes`, `notaGeral`, nem o CRUD de players existente.

---

### Task 1: Model `Draw` + migração

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/<timestamp>_draws/migration.sql` (gerado pelo Prisma)

**Interfaces:**
- Produces: `prisma.draw` com `create`/`findMany`; campos `id`, `createdAt`, `tamanhoTime: Int`, `resultado: Json`.

- [ ] **Step 1: Adicionar o model ao schema**

Modify `prisma/schema.prisma` — adicione ao final:

```prisma
model Draw {
  id          String   @id @default(cuid())
  createdAt   DateTime @default(now())
  tamanhoTime Int
  resultado   Json
}
```

- [ ] **Step 2: Criar e aplicar a migração**

Run: `pnpm prisma migrate dev --name draws`
Expected: cria `prisma/migrations/<timestamp>_draws/`, aplica no DB local (tabela `Draw`) e regenera o client (agora com `prisma.draw`). Termina com "Your database is now in sync with your schema".

- [ ] **Step 3: Verificar o build**

Run: `pnpm build`
Expected: `prisma generate` + `prisma migrate deploy` + `next build` concluem sem erro.

- [ ] **Step 4: Commit**

```bash
git add prisma/schema.prisma prisma/migrations
git commit -m "feat: model Draw (sorteio salvo) + migração"
```

---

### Task 2: Validação + API routes `/api/draws`

**Files:**
- Modify: `src/lib/validacao.ts` (adiciona `drawInput`)
- Modify: `src/lib/validacao.test.ts` (testes de `drawInput`)
- Create: `src/app/api/draws/route.ts`

**Interfaces:**
- Consumes: `prisma` de `@/lib/db`; `sortearTimes` de `@/lib/sortear`.
- Produces:
  - `drawInput` (Zod) — `{ tamanhoTime: number(int≥2), jogadorIds: string[] (≥1) }`.
  - `POST /api/draws` → cria e retorna o `Draw` (201). `GET /api/draws` → `Draw[]` (recentes, novo→antigo, ≤50).

- [ ] **Step 1: Escrever o teste que falha (validação)**

Modify `src/lib/validacao.test.ts` — adicione:

```ts
import { playerInput, drawInput } from "./validacao";

describe("drawInput", () => {
  it("aceita entrada válida", () => {
    const r = drawInput.safeParse({ tamanhoTime: 2, jogadorIds: ["a", "b", "c"] });
    expect(r.success).toBe(true);
  });

  it("rejeita tamanhoTime menor que 2", () => {
    const r = drawInput.safeParse({ tamanhoTime: 1, jogadorIds: ["a", "b"] });
    expect(r.success).toBe(false);
  });

  it("rejeita tamanhoTime não-inteiro", () => {
    const r = drawInput.safeParse({ tamanhoTime: 2.5, jogadorIds: ["a", "b"] });
    expect(r.success).toBe(false);
  });

  it("rejeita jogadorIds vazio", () => {
    const r = drawInput.safeParse({ tamanhoTime: 2, jogadorIds: [] });
    expect(r.success).toBe(false);
  });
});
```

(Mantenha o `import { playerInput }` existente — junte os nomes no mesmo import ou deixe a linha antiga e adicione `drawInput`; garanta que ambos ficam importados.)

- [ ] **Step 2: Rodar e ver falhar**

Run: `pnpm test`
Expected: FAIL — `drawInput` não existe / não exportado.

- [ ] **Step 3: Implementar o schema**

Modify `src/lib/validacao.ts` — adicione ao final:

```ts
export const drawInput = z.object({
  tamanhoTime: z.number().int().min(2),
  jogadorIds: z.array(z.string()).min(1),
});

export type DrawInput = z.infer<typeof drawInput>;
```

- [ ] **Step 4: Rodar e ver passar**

Run: `pnpm test`
Expected: PASS — os 4 novos testes de `drawInput` + todos os anteriores.

- [ ] **Step 5: Implementar as rotas**

Create `src/app/api/draws/route.ts`:

```ts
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

  const jogadores = await prisma.player.findMany({
    where: { id: { in: parsed.data.jogadorIds } },
  });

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
```

Nota: se o import `{ Prisma }` de `@/generated/prisma/client` não resolver com o generator do Prisma 7, troque o cast por `resultado as unknown as object` e remova o import de `Prisma` — o campo `Json` aceita o objeto em runtime; o cast é só para o TypeScript.

- [ ] **Step 6: Verificar os endpoints manualmente**

Com `pnpm dev` rodando e alguns jogadores cadastrados no DB local (pegue ids com `curl -s localhost:3000/api/players`):

```bash
# pegue 4 ids reais e substitua abaixo
curl -s -X POST localhost:3000/api/draws -H 'content-type: application/json' \
  -d '{"tamanhoTime":2,"jogadorIds":["ID1","ID2","ID3","ID4"]}'
echo
curl -s localhost:3000/api/draws | head -c 400; echo
# validação: tamanhoTime inválido → 400
curl -s -o /dev/null -w "%{http_code}\n" -X POST localhost:3000/api/draws \
  -H 'content-type: application/json' -d '{"tamanhoTime":1,"jogadorIds":["ID1"]}'
# gente insuficiente (1 id, duplas) → 400
curl -s -o /dev/null -w "%{http_code}\n" -X POST localhost:3000/api/draws \
  -H 'content-type: application/json' -d '{"tamanhoTime":2,"jogadorIds":["ID1"]}'
```

Expected: o 1º devolve um `Draw` com `id`, `tamanhoTime`, `resultado` (times/reservas/espalhamento) e `createdAt`; o `GET` lista incluindo-o; os dois últimos retornam `400`.

- [ ] **Step 7: Commit**

```bash
git add src/lib/validacao.ts src/lib/validacao.test.ts src/app/api/draws/route.ts
git commit -m "feat: API /api/draws (sorteio no servidor + histórico)"
```

---

### Task 3: Frontend — sorteio salvo, histórico do dia e polling

**Files:**
- Modify: `src/lib/types.ts` (tipo `Draw`)
- Modify: `src/lib/api.ts` (`getSorteios`, `criarSorteio`)
- Modify: `src/app/page.tsx` (rework completo da home)

**Interfaces:**
- Consumes: `GET/POST /api/draws`; `Player` type; `TimeCard`; `notaGeral`/`ResultadoSorteio` via tipos.
- Produces:
  - `interface Draw { id: string; createdAt: string; tamanhoTime: number; resultado: ResultadoSorteio }`
  - `getSorteios(): Promise<Draw[]>`, `criarSorteio(data: { tamanhoTime: number; jogadorIds: string[] }): Promise<Draw>`.

- [ ] **Step 1: Adicionar o tipo `Draw`**

Modify `src/lib/types.ts` — adicione ao final:

```ts
import type { ResultadoSorteio } from "./sortear";

export interface Draw {
  id: string;
  createdAt: string;
  tamanhoTime: number;
  resultado: ResultadoSorteio;
}
```

- [ ] **Step 2: Adicionar os helpers de API**

Modify `src/lib/api.ts` — troque a primeira linha de import e adicione as duas funções ao final:

```ts
import type { Player, NovoPlayer, Draw } from "./types";
```

```ts
export function getSorteios(): Promise<Draw[]> {
  return fetch("/api/draws", { cache: "no-store" }).then((r) => ok<Draw[]>(r));
}

export function criarSorteio(data: { tamanhoTime: number; jogadorIds: string[] }): Promise<Draw> {
  return fetch("/api/draws", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  }).then((r) => ok<Draw>(r));
}
```

- [ ] **Step 3: Reescrever a home**

Modify `src/app/page.tsx` — substitua TODO o conteúdo por:

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import type { Player, Draw } from "@/lib/types";
import { getPlayers, getSorteios, criarSorteio } from "@/lib/api";
import { TimeCard } from "@/components/TimeCard";

const TAMANHOS_TIME = [
  { v: 2, label: "Duplas" },
  { v: 3, label: "Trios" },
];

const POLL_MS = 5000;

function equilibrioLabel(espalhamento: number): string {
  if (espalhamento <= 0.5) return "Equilíbrio perfeito";
  if (espalhamento <= 1.2) return "Bem equilibrado";
  return "Equilíbrio ok";
}

function ehHoje(iso: string): boolean {
  const d = new Date(iso);
  const hoje = new Date();
  return (
    d.getFullYear() === hoje.getFullYear() &&
    d.getMonth() === hoje.getMonth() &&
    d.getDate() === hoje.getDate()
  );
}

function horaLocal(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function Placar({ resultado }: { resultado: Draw["resultado"] }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-sand-line bg-surface p-4 shadow-[0_10px_28px_-20px_rgba(23,48,46,0.35)]">
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="font-display text-sm font-bold uppercase tracking-wide text-ink">
            Equilíbrio
          </span>
          <span className="text-xs text-ink-soft">
            diferença {resultado.espalhamento.toFixed(1)} pts
          </span>
        </div>
        <div
          className="h-2.5 w-full overflow-hidden rounded-full bg-sand-line"
          role="img"
          aria-label={`${equilibrioLabel(resultado.espalhamento)}, diferença ${resultado.espalhamento.toFixed(1)} pontos`}
        >
          <div
            className="h-full rounded-full bg-linear-to-r from-sea to-sun transition-[width] duration-700 ease-out"
            style={{ width: `${Math.max(8, 100 - resultado.espalhamento * 22)}%` }}
          />
        </div>
        <p className="mt-2 text-sm font-medium text-ink-soft">
          {equilibrioLabel(resultado.espalhamento)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {resultado.times.map((t, i) => (
          <div key={i} className="animate-rise-in" style={{ animationDelay: `${i * 90}ms` }}>
            <TimeCard titulo={`Time ${i + 1}`} jogadores={t.jogadores} mediaNota={t.mediaNota} />
          </div>
        ))}
      </div>

      {resultado.reservas.length > 0 && (
        <div className="rounded-2xl border border-dashed border-sand-line bg-surface-warm p-4">
          <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-ink-soft">
            Reservas · rodízio
          </h3>
          <ul className="flex flex-wrap gap-2">
            {resultado.reservas.map((r) => (
              <li
                key={r.id}
                className="rounded-full border border-sand-line bg-surface px-3 py-1 text-sm text-ink-soft"
              >
                {r.nome}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [presentes, setPresentes] = useState<Set<string>>(new Set());
  const [tamanhoTime, setTamanhoTime] = useState(2);
  const [draws, setDraws] = useState<Draw[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [sorteando, setSorteando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sorteioNovo, setSorteioNovo] = useState(false);
  const latestIdRef = useRef<string | null>(null);

  useEffect(() => {
    async function carregar() {
      try {
        const [ps, ds] = await Promise.all([getPlayers(), getSorteios()]);
        setPlayers(ps);
        setPresentes(new Set(ps.map((p) => p.id)));
        setDraws(ds);
        latestIdRef.current = ds[0]?.id ?? null;
        setErro(null);
      } catch {
        setErro("Falha ao carregar os dados");
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  useEffect(() => {
    const timer = setInterval(async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      try {
        const ds = await getSorteios();
        const novoId = ds[0]?.id ?? null;
        if (novoId !== latestIdRef.current) {
          latestIdRef.current = novoId;
          setDraws(ds);
          setSorteioNovo(true);
        }
      } catch {
        // silencioso: tenta de novo no próximo ciclo
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!sorteioNovo) return;
    const t = setTimeout(() => setSorteioNovo(false), 4000);
    return () => clearTimeout(t);
  }, [sorteioNovo]);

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

  async function sortear() {
    setErro(null);
    setSorteando(true);
    try {
      await criarSorteio({ tamanhoTime, jogadorIds: [...presentes] });
      const ds = await getSorteios();
      latestIdRef.current = ds[0]?.id ?? null;
      setDraws(ds);
      setSorteioNovo(false);
    } catch {
      setErro("Não foi possível sortear. Confira se há gente suficiente e tente de novo.");
    } finally {
      setSorteando(false);
    }
  }

  const qtdPresentes = presentes.size;
  const podeJogar = players.length > 0;
  const atual = draws[0] ?? null;
  const historicoHoje = draws.filter((d, i) => i > 0 && ehHoje(d.createdAt));

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-sand-line bg-linear-to-br from-sun-soft via-surface-warm to-surface p-6 shadow-[0_18px_44px_-26px_rgba(232,85,31,0.5)]">
        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
          Bora sortear os times
        </h1>
        <p className="mt-1 text-ink-soft">
          Marque quem chegou, escolha duplas ou trios e deixe o sorteio equilibrar tudo. O resultado
          fica salvo pra todo mundo ver.
        </p>

        {podeJogar && (
          <div className="mt-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-sand-line bg-surface p-1">
                {TAMANHOS_TIME.map(({ v, label }) => (
                  <button
                    key={v}
                    onClick={() => setTamanhoTime(v)}
                    aria-pressed={tamanhoTime === v}
                    className={
                      "rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea " +
                      (tamanhoTime === v ? "bg-sea text-white" : "text-ink-soft hover:text-ink")
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="font-display text-sm font-semibold tabular-nums text-ink-soft">
                Presentes: {qtdPresentes}/{players.length}
              </span>
            </div>

            <button
              onClick={sortear}
              disabled={qtdPresentes < tamanhoTime || sorteando}
              className="rounded-xl bg-sun px-6 py-4 font-display text-lg font-extrabold text-white shadow-[0_14px_28px_-10px_rgba(232,85,31,0.65)] transition-colors hover:bg-sun-deep disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2"
            >
              {sorteando ? "Sorteando..." : atual ? "Sortear de novo" : "Sortear"}
            </button>
          </div>
        )}
      </section>

      {erro && (
        <p className="rounded-xl bg-sun-soft px-3 py-2 text-sm font-medium text-sun-deep">{erro}</p>
      )}

      {carregando ? (
        <p className="text-ink-soft">Carregando...</p>
      ) : players.length === 0 ? (
        !erro && (
          <p className="text-ink-soft">
            Cadastre jogadores na aba <span className="font-semibold text-ink">Jogadores</span> primeiro.
          </p>
        )
      ) : (
        <>
          <div className="rounded-2xl border border-sand-line bg-surface p-4 shadow-[0_10px_28px_-20px_rgba(23,48,46,0.35)]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-ink-soft">Quem está na areia hoje?</span>
              <div className="flex gap-3 text-sm font-medium">
                <button onClick={() => marcarTodos(true)} className="text-sea hover:underline">
                  Todos
                </button>
                <button onClick={() => marcarTodos(false)} className="text-ink-soft hover:underline">
                  Nenhum
                </button>
              </div>
            </div>
            <ul className="flex flex-wrap gap-2">
              {players.map((p) => {
                const presente = presentes.has(p.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => togglePresente(p.id)}
                      aria-pressed={presente}
                      className={
                        "flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sea " +
                        (presente
                          ? "border-sea bg-sea-soft text-ink"
                          : "border-sand-line bg-surface text-ink-soft hover:border-sea")
                      }
                    >
                      {presente && <span aria-hidden="true">✓</span>}
                      {p.nome}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {sorteioNovo && (
            <p className="rounded-xl bg-sea-soft px-3 py-2 text-sm font-semibold text-sea-deep">
              Sorteio novo! ✨
            </p>
          )}

          {atual ? (
            <Placar resultado={atual.resultado} />
          ) : (
            <p className="text-ink-soft">
              Nenhum sorteio ainda hoje. Marque os presentes e toque em <span className="font-semibold text-ink">Sortear</span>.
            </p>
          )}

          {historicoHoje.length > 0 && (
            <div className="flex flex-col gap-2">
              <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink-soft">
                Histórico de hoje
              </h2>
              {historicoHoje.map((d) => (
                <details
                  key={d.id}
                  className="rounded-2xl border border-sand-line bg-surface-warm px-4 py-3"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm text-ink">
                    <span className="font-display font-semibold tabular-nums">{horaLocal(d.createdAt)}</span>
                    <span className="text-ink-soft">
                      {d.tamanhoTime === 2 ? "Duplas" : "Trios"} · {d.resultado.times.length} times
                    </span>
                  </summary>
                  <div className="mt-3">
                    <Placar resultado={d.resultado} />
                  </div>
                </details>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Verificar tipos, testes e build**

Run: `pnpm lint && pnpm test && pnpm build`
Expected: lint limpo; testes verdes; build ok.

- [ ] **Step 5: Verificar de ponta a ponta no navegador**

Com `pnpm dev` + jogadores cadastrados no DB local. Use o Playwright MCP:
1. Abra `/`. Sem sorteio → aparece "Nenhum sorteio ainda hoje". Marque presentes, escolha Duplas, clique **Sortear** → o placar aparece (times + equilíbrio + reservas).
2. Recarregue a página (`browser_navigate` de novo) → o **mesmo** sorteio persiste (veio do servidor).
3. Sorteie de novo → o anterior aparece em **"Histórico de hoje"** (expansível, mostra os times).
4. **Polling:** abra uma segunda aba/contexto em `/`, sorteie na primeira → a segunda reflete o novo sorteio em ≤5s, com o aviso "Sorteio novo! ✨".
5. Tire um screenshot do placar + histórico.
Descreva cada passo observado no report.

- [ ] **Step 6: Commit**

```bash
git add src/lib/types.ts src/lib/api.ts src/app/page.tsx
git commit -m "feat: home usa sorteio salvo + histórico do dia + polling 5s"
```

---

## Notas de execução

- O DB local de dev deve estar de pé antes da Task 1 (o controller sobe e injeta o `.env`). A migração `draws` fica commitada e é aplicada no Neon no deploy via `prisma migrate deploy`.
- Nada de novo na Vercel além da migração automática no build.
