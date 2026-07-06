# Sorteador de Duplas — Vôlei de Areia

**Data:** 2026-07-06
**Status:** Aprovado (design)

## Objetivo

App para cadastrar jogadores de vôlei de areia com 3 habilidades (ataque,
levantamento, recepção, nota de 1 a 5 cada) e **sortear times equilibrados pelo
nível** dos jogadores. Times podem ser duplas (2) ou trios (3), escolhidos na
hora do sorteio. Deploy simples na Vercel.

## Não-objetivos (YAGNI)

- Sem login/autenticação (ferramenta pessoal).
- Sem histórico de sorteios / estatísticas de partidas.
- Sem agendamento de confrontos (quem joga contra quem) — só a formação dos times.
- Sem app mobile nativo (é web responsivo, usável no celular).

## Stack

- **Next.js 15 (App Router) + TypeScript** — front + backend no mesmo app.
  As API routes fazem o papel do "backend simples". Deploy 1-clique na Vercel.
- **Tailwind CSS** — visual limpo e mobile-first.
- **Prisma + Postgres (Neon)** — um único `DATABASE_URL` para dev e produção.
- **Vitest** — testes do algoritmo de sorteio (a lógica crítica).
- **Zod** — validação de entrada nas API routes.

## Estrutura de pastas

```
sorteador-time-nivel/
├─ prisma/
│  └─ schema.prisma            # modelo Player
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx
│  │  ├─ page.tsx              # tela principal: presença + sorteio
│  │  ├─ jogadores/
│  │  │  └─ page.tsx           # cadastro/edição/exclusão de jogadores
│  │  └─ api/
│  │     └─ players/
│  │        ├─ route.ts        # GET (listar), POST (criar)
│  │        └─ [id]/route.ts   # PUT (editar), DELETE (excluir)
│  ├─ components/              # componentes de UI reutilizáveis
│  └─ lib/
│     ├─ sortear.ts            # algoritmo puro (testável, sem deps de UI/DB)
│     ├─ jogador.ts            # helpers de domínio (notaGeral, etc.)
│     └─ db.ts                 # singleton do PrismaClient
├─ src/lib/sortear.test.ts     # testes Vitest
├─ .env.example                # DATABASE_URL de exemplo
└─ README.md                   # setup local + deploy Vercel
```

## Modelo de dados

Um jogador = nome + as 3 habilidades. Não existe um campo "posição" separado; a
"posição" na prática é o conjunto das 3 notas.

```prisma
model Player {
  id           String   @id @default(cuid())
  nome         String
  ataque       Int      // 1..5
  levantamento Int      // 1..5
  recepcao     Int      // 1..5
  createdAt    DateTime @default(now())
}
```

**Nota geral** de um jogador = `(ataque + levantamento + recepcao) / 3`.
É essa nota que o sorteio usa para equilibrar.

## Backend (API routes)

Validação com Zod; notas devem ser inteiros de 1 a 5; nome não-vazio.

| Método | Rota                | Corpo / Ação                              | Resposta            |
|--------|---------------------|-------------------------------------------|---------------------|
| GET    | `/api/players`      | listar todos (ordenado por nome)          | `Player[]`          |
| POST   | `/api/players`      | `{nome, ataque, levantamento, recepcao}`  | `Player` (201)      |
| PUT    | `/api/players/[id]` | `{nome, ataque, levantamento, recepcao}`  | `Player`            |
| DELETE | `/api/players/[id]` | remove o jogador                          | `204`               |

Erros de validação → `400` com mensagem. ID inexistente → `404`.

## Algoritmo de sorteio (`lib/sortear.ts`)

Função pura e testável, roda no cliente (é rápida, não precisa de round-trip ao
backend). Assinatura conceitual:

```
sortearTimes(jogadores, tamanhoTime, rng?) -> {
  times:    Array<{ jogadores: Jogador[], somaNota: number, mediaNota: number }>,
  reservas: Jogador[],
  espalhamento: number   // maior soma - menor soma (0 = perfeito)
}
```

**Objetivo:** todos os times têm o mesmo tamanho e a **soma das notas gerais de
cada time fica o mais parecida possível entre si**. Como é um *sorteio*, o
resultado precisa variar a cada clique sem deixar de ser equilibrado.

**Passos:**

1. Calcula `notaGeral` de cada jogador presente.
2. `numTimes = floor(N / tamanhoTime)`; `reservasCount = N - numTimes*tamanhoTime`.
   Se `numTimes == 0` → erro ("jogadores insuficientes para formar 1 time").
3. Roda `ITER = 2000` iterações. Em cada uma:
   - Embaralha todos os presentes (Fisher-Yates usando o `rng` injetável).
   - Os primeiros `numTimes*tamanhoTime` jogam; o resto são reservas daquela
     iteração (reserva também é sorteada, para ser justo).
   - Particiona os que jogam em grupos consecutivos de `tamanhoTime` → times.
   - Mede o **espalhamento** = `max(somaTime) - min(somaTime)`.
4. Coleta os candidatos com `espalhamento <= melhorEspalhamento + EPS`
   (`EPS ≈ 0.34`, ~1/3 de ponto — a granularidade da nota geral). Se ficarem
   poucos candidatos, amplia para os ~10 melhores.
5. **Sorteia um candidato ao acaso** entre os quase-ótimos → equilíbrio + variedade.

**RNG injetável:** um PRNG semeável (ex.: mulberry32). Em produção usa semente
aleatória; nos testes recebe semente fixa → resultados reproduzíveis.

## Telas (UI)

**`/jogadores` — Cadastro**
- Lista de jogadores com nome e as 3 notas.
- Formulário para adicionar (nome + stepper/segmented de 1 a 5 por habilidade).
- Editar e excluir cada jogador.

**`/` — Sorteio (principal)**
- Seletor de tamanho de time: **Duplas (2)** / **Trios (3)** (segmented control).
- Lista dos jogadores cadastrados, cada um com checkbox **"presente hoje"**
  (nem todo mundo aparece; só os marcados entram no sorteio). Botão "marcar
  todos". A presença fica no estado da página (não persiste).
- Botão **"Sortear"** → roda o algoritmo no cliente.
- Resultado: um card por time mostrando os nomes + soma/média da nota do time;
  seção separada listando as **reservas**. Botão **"Sortear de novo"**.
- Estado vazio: aviso pedindo para cadastrar/marcar jogadores.

## Testes (Vitest, `lib/sortear.test.ts`)

- Forma o número certo de times para N divisível e não-divisível.
- Ninguém é repetido; ninguém some (soma de jogadores em times + reservas = N).
- Reservas = N mod tamanhoTime.
- Erro quando `N < tamanhoTime`.
- Com semente fixa e cenário conhecido, o espalhamento fica dentro de um limite
  pequeno (verifica que realmente equilibra).
- Suporta `tamanhoTime` 2 e 3.

## Deploy (Vercel)

1. `git init` + push para um repositório no GitHub.
2. Criar banco no **Neon** (free tier) → copiar a connection string.
3. Import do repo na Vercel; setar env var `DATABASE_URL`.
4. Rodar `prisma migrate deploy` na build (script de build do package.json:
   `prisma generate && prisma migrate deploy && next build`).
5. Passo a passo detalhado no `README.md`.

Local: `.env` com `DATABASE_URL` (pode ser o mesmo Neon), `pnpm prisma migrate dev`,
`pnpm dev`.
