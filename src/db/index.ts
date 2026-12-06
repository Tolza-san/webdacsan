import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { getEnv, type Env } from "@/lib/env";
import * as schema from "./schema";

/** Một client libSQL dùng được cho cả file SQLite (local) lẫn Turso (preview, production). */
export function createDb(env: Pick<Env, "DATABASE_URL" | "DATABASE_AUTH_TOKEN">) {
  const client = createClient({ url: env.DATABASE_URL, authToken: env.DATABASE_AUTH_TOKEN });
  // File SQLite (local, e2e): chờ khoá thay vì lỗi SQLITE_BUSY ngay khi tiến trình khác đang đọc/ghi.
  // Lệnh chạy trước mọi truy vấn khác vì client file SQLite dùng một kết nối tuần tự.
  if (env.DATABASE_URL.startsWith("file:")) void client.execute("PRAGMA busy_timeout = 5000").catch(() => {});
  return drizzle(client, { schema });
}

export type Db = ReturnType<typeof createDb>;
/** Transaction của Db; hàm nhận `DbHoacTx` chạy được độc lập hoặc bên trong transaction của nơi gọi. */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export type DbHoacTx = Db | Tx;

let cached: Db | undefined;

/** DB của ứng dụng, tạo từ biến môi trường ở lần gọi đầu tiên. */
export function getDb(): Db {
  cached ??= createDb(getEnv());
  return cached;
}
