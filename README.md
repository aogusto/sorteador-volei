# Sorteador de Duplas — Vôlei de Areia

Cadastre jogadores (ataque, levantamento, recepção — notas de 1 a 5) e sorteie
times equilibrados (duplas ou trios) pelo nível.

## Rodar localmente

1. `pnpm install`
2. Tenha um Postgres disponível (um Neon gratuito em [neon.tech](https://neon.tech)
   ou uma instância local).
3. Copie `.env.example` para `.env` e preencha `DATABASE_URL`. Localmente essa
   variável já é suficiente (não precisa de `DIRECT_URL`).
4. `pnpm prisma migrate dev` (cria a tabela e gera o client).
5. `pnpm dev` → <http://localhost:3000>

## Testes

`pnpm test` (algoritmo de sorteio e validação).

## Deploy na Vercel

1. Suba o repositório no GitHub.
2. Em [vercel.com](https://vercel.com), importe o repositório.
3. Crie o banco no [Neon](https://neon.tech) e, em
   *Settings → Environment Variables*, adicione **duas** variáveis:
   - `DATABASE_URL` — connection string **pooled** do Neon (host com
     `-pooler`), usada pela aplicação em runtime.
   - `DIRECT_URL` — connection string **direta/unpooled** do Neon (sem
     `-pooler`), usada apenas para rodar as migrações. O Neon recomenda isso
     porque o lock de sessão do `prisma migrate deploy` não é confiável sobre
     a conexão pooled (PgBouncer).
4. Deploy. O script de build roda `prisma generate && prisma migrate deploy`
   automaticamente antes do `next build`, aplicando as migrações no banco
   (via `DIRECT_URL`, com fallback para `DATABASE_URL` caso `DIRECT_URL` não
   esteja definida).
