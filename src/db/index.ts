import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { getEnv, type Env } from "@/lib/env";
import * as schema from "./schema";

/** Một client libSQL dùng được cho cả file SQLite (local) lẫn Turso (preview, production). */
export function createDb(env: Pick<Env, "DATABASE_URL" | "DATABASE_AUTH_TOKEN">) {
  const client = createClient({ url: env.DATABASE_URL, authToken: env.DATABASE_AUTH_TOKEN });
  return drizzle(client, { schema });
}

export type Db = ReturnType<typeof createDb>;

let cached: Db | undefined;

/** DB của ứng dụng, tạo từ biến môi trường ở lần gọi đầu tiên. */
export function getDb(): Db {
  cached ??= createDb(getEnv());
  return cached;
}
