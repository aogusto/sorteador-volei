import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations (`prisma migrate deploy`/`dev`) prefer Neon's DIRECT/unpooled
// connection: the session-level advisory lock they take is unreliable over
// the pooled PgBouncer connection (`-pooler` host) used by the app runtime.
// `env()` from `prisma/config` throws if the variable is unset, so it can't
// express a fallback — read `process.env` directly instead. Locally only
// `DATABASE_URL` is usually set, so this keeps `pnpm dev`/`migrate dev`
// working unchanged.
const url = process.env.DIRECT_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: { url },
});
