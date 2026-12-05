import { loadEnvConfig } from "@next/env";
import { z } from "zod";
import { createDb, type Db } from "@/db";
import { checkDatabaseTarget } from "@/db/migrate-guard";
import { APP_ENVS, devToolsEnabled, getEnv, type Env } from "@/lib/env";

/**
 * Phần chung của các script `db:*`: nạp .env* như Next.js, kiểm tra biến môi trường,
 * chạy chốt chặn DB đích và in ra DB sẽ bị tác động.
 */
export function prepare(options: { devOnly: boolean }): { env: Env; db: Db } {
  loadEnvConfig(process.cwd());
  const env = getEnv();

  if (options.devOnly && !devToolsEnabled(env)) {
    fail("Lệnh này không chạy ở production.");
  }

  const check = checkDatabaseTarget(env);
  if (!check.ok) fail(check.reason);

  console.log(`[${env.APP_ENV}] DB đích: ${check.target}`);
  return { env, db: createDb(env) };
}

const schemaDb = z.object({
  APP_ENV: z.enum(APP_ENVS),
  DATABASE_URL: z.string().min(1),
  DATABASE_AUTH_TOKEN: z.string().optional(),
});

/**
 * Như `prepare` nhưng chỉ kiểm biến DB (APP_ENV, DATABASE_URL, DATABASE_AUTH_TOKEN), cho các lệnh
 * chạy với DB production từ máy hoặc GitHub Actions (migrate, tạo admin): không cần đủ biến Resend, Blob…
 * Chốt chặn DB đích vẫn áp dụng.
 */
export function prepareDb(): { env: z.infer<typeof schemaDb>; db: Db } {
  loadEnvConfig(process.cwd());
  const kt = schemaDb.safeParse({ ...process.env, DATABASE_AUTH_TOKEN: process.env.DATABASE_AUTH_TOKEN || undefined });
  if (!kt.success) fail(`Biến môi trường không hợp lệ:
${z.prettifyError(kt.error)}`);
  const env = kt.data!;
  if (!env.DATABASE_URL.startsWith("file:") && !env.DATABASE_AUTH_TOKEN) fail("DATABASE_AUTH_TOKEN là bắt buộc khi dùng Turso");
  const check = checkDatabaseTarget(env);
  if (!check.ok) fail(check.reason);
  console.log(`[${env.APP_ENV}] DB đích: ${check.target}`);
  return { env, db: createDb(env) };
}

export function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

export async function run(task: () => Promise<void>): Promise<void> {
  try {
    await task();
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
}
