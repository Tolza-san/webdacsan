import { loadEnvConfig } from "@next/env";
import { createDb, type Db } from "@/db";
import { checkDatabaseTarget } from "@/db/migrate-guard";
import { devToolsEnabled, getEnv, type Env } from "@/lib/env";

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
