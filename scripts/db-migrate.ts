import { loadEnvConfig } from "@next/env";
import { z } from "zod";
import { createDb } from "@/db";
import { checkDatabaseTarget } from "@/db/migrate-guard";
import { applyMigrations } from "@/db/tasks";
import { APP_ENVS } from "@/lib/env";
import { fail, run } from "./lib";

/**
 * Áp migration. Chạy trong bước build (`pnpm build`) ở local/CI/preview.
 * **Production** thì không migrate trong build Vercel: GitHub Actions migrate trước rồi mới gọi
 * deploy hook (.github/workflows/trien-khai-production.yml), để build lỗi không để lại DB đã đổi
 * một nửa và code cũ vẫn chạy được trong lúc chờ deploy. Đặt MIGRATE_TRONG_BUILD=1 để ép chạy.
 *
 * Chỉ kiểm biến DB (không cần đủ biến production như Resend, Blob…) vì workflow chỉ có biến DB.
 */
const schema = z.object({
  APP_ENV: z.enum(APP_ENVS),
  DATABASE_URL: z.string().min(1),
  DATABASE_AUTH_TOKEN: z.string().optional(),
});

void run(async () => {
  loadEnvConfig(process.cwd());
  if (process.env.VERCEL_ENV === "production" && process.env.MIGRATE_TRONG_BUILD !== "1") {
    console.log("[production] Bỏ qua migrate trong build: GitHub Actions đã migrate trước khi gọi deploy hook.");
    return;
  }
  const kt = schema.safeParse({ ...process.env, DATABASE_AUTH_TOKEN: process.env.DATABASE_AUTH_TOKEN || undefined });
  if (!kt.success) fail(`Biến môi trường không hợp lệ:\n${z.prettifyError(kt.error)}`);
  const env = kt.data!;
  if (!env.DATABASE_URL.startsWith("file:") && !env.DATABASE_AUTH_TOKEN) fail("DATABASE_AUTH_TOKEN là bắt buộc khi dùng Turso");
  const check = checkDatabaseTarget(env);
  if (!check.ok) fail(check.reason);
  console.log(`[${env.APP_ENV}] DB đích: ${check.target}`);
  await applyMigrations(createDb(env));
  console.log("✓ Đã áp migration.");
});
