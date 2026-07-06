# Sorteio salvo + histórico do dia

**Data:** 2026-07-06
**Status:** Aprovado (design)

## Objetivo

Persistir o sorteio no servidor para ser compartilhado: quando alguém sorteia,
o resultado fica salvo e todos veem o mesmo. Manter um **log/histórico** dos
sorteios do dia, e refletir sorteios novos (feitos por outras pessoas) quase em
tempo real.

Hoje o sorteio roda só no navegador de quem clica e é efêmero (estado React).

## Decisões-chave

- **Tempo real via polling (5s), não WebSocket.** A Vercel roda funções
  serverless que não mantêm conexão aberta — WebSocket puro no Next.js não
  funciona lá sem um serviço externo (Pusher/Ably/etc.), o que é overkill para
  este app. Polling a cada 5s funciona nativamente na Vercel e entrega o mesmo
  efeito prático (sorteio novo aparece em ≤5s).
- **Sorteio roda no servidor** (fonte única da verdade). O cliente envia quem
  está presente; o servidor sorteia, salva e devolve. Todos veem o mesmo
  resultado salvo.
- **Snapshot completo** no registro do sorteio (nomes + notas no momento do
  sorteio), para que editar/excluir um jogador depois não corrompa o histórico.
- **Histórico "de hoje"**: a lista mostra os sorteios cujo dia (no fuso do
  navegador de quem vê) é hoje. Formatação de data/hora client-side → correta
  para cada pessoa sem lógica de timezone no servidor.

## Não-objetivos (YAGNI)

- Sem WebSocket / serviço de realtime externo.
- Sem editar/apagar sorteios salvos (é um log; só cresce).
- Sem autenticação / autoria ("quem sorteou").
- Sem paginação do histórico (basta um limite de registros recentes).

## Modelo de dados

Novo model no `prisma/schema.prisma`:

```prisma
model Draw {
  id          String   @id @default(cuid())
  createdAt   DateTime @default(now())
  tamanhoTime Int
  resultado   Json     // snapshot ResultadoSorteio (ver abaixo)
}
```

`resultado` é o JSON do `ResultadoSorteio` retornado por `sortearTimes`, com os
jogadores em snapshot:

```
{
  times: [{ jogadores: [{ id, nome, ataque, levantamento, recepcao }], somaNota, mediaNota }],
  reservas: [{ id, nome, ataque, levantamento, recepcao }],
  espalhamento: number
}
```

Migração via `prisma migrate dev --name draws`.

## Backend (API routes)

Validação com Zod.

| Método | Rota          | Corpo / Ação                                   | Resposta            |
|--------|---------------|------------------------------------------------|---------------------|
| POST   | `/api/draws`  | `{ tamanhoTime: int≥2, jogadorIds: string[] }` | `Draw` (201)        |
| GET    | `/api/draws`  | lista os sorteios recentes (novo→antigo, limit 50) | `Draw[]`        |

**POST `/api/draws`:**
1. Valida o corpo (Zod): `tamanhoTime` inteiro ≥ 2; `jogadorIds` array não-vazio
   de strings. → 400 se inválido.
2. `prisma.player.findMany({ where: { id: { in: jogadorIds } } })`.
3. `const resultado = sortearTimes(jogadores, tamanhoTime)` (função pura de
   `@/lib/sortear`, rodando no servidor). Se lançar (jogadores insuficientes para
   o tamanho do time) → 400 com a mensagem.
4. `prisma.draw.create({ data: { tamanhoTime, resultado } })` → retorna o draw (201).

**GET `/api/draws`:** `prisma.draw.findMany({ orderBy: { createdAt: "desc" }, take: 50 })`.

## Frontend

**Tipos (client):** `interface Draw { id: string; createdAt: string; tamanhoTime: number; resultado: ResultadoSorteio }`.

**`lib/api.ts`** ganha: `criarSorteio({ tamanhoTime, jogadorIds })` (POST) e
`getSorteios()` (GET).

**Home (`/`)** deixa de sortear no cliente:
- Ao montar: `getSorteios()` → mostra o **último** (primeiro da lista) como o
  placar atual; os demais **de hoje** vão para "Histórico de hoje".
- Seleção de presentes continua client-side. "Sortear" → `criarSorteio(...)` com
  os `jogadorIds` presentes e o `tamanhoTime` → o draw retornado vira o placar.
- **Polling 5s:** `setInterval` chamando `getSorteios()`; se o id do mais recente
  mudou (alguém sorteou), atualiza o placar com um destaque sutil ("sorteio
  novo"). Pausa quando a aba está oculta (`document.hidden` / `visibilitychange`)
  e retoma ao voltar. Limpa o intervalo no unmount.
- **Histórico de hoje:** lista abaixo do placar com os sorteios cujo
  `createdAt` cai no dia de hoje (fuso do navegador); cada item mostra horário +
  resumo (nº de times, tamanho) e expande para ver os times/reservas. Reusa o
  `TimeCard` (ou um resumo compacto) na expansão.

O placar atual e o `TimeCard` já existentes são reaproveitados; a "medida de
equilíbrio" continua derivada de `resultado.espalhamento`.

## Testes

- **Vitest:** schema Zod do `POST /api/draws` (aceita válido; rejeita
  `tamanhoTime` < 2 / não-inteiro e `jogadorIds` vazio).
- O `sortearTimes` já é testado (não muda).
- **Navegador (Playwright):** sortear → salva e aparece o placar; recarregar a
  página → o mesmo sorteio persiste; uma segunda aba vê o sorteio novo em ≤5s
  (polling); o histórico lista os sorteios do dia e expande.

## Deploy

Sem novidade de infra: mesmas Vercel + Neon. A migração `draws` roda no build
(`prisma migrate deploy`) como as demais. Polling é só um GET repetido — nada a
configurar.
