import fs from "node:fs";
import { createClient } from "@libsql/client";
import { loadEnvConfig } from "@next/env";
import { describeDatabase } from "../src/db/migrate-guard";
import { xuatSql } from "../src/db/sao-luu";
import { fail, run } from "./lib";

/**
 * Xuất DB ra file SQL: `pnpm db:sao-luu <file.sql>` (mặc định sao-luu.sql).
 * Chỉ cần DATABASE_URL (+ DATABASE_AUTH_TOKEN với Turso); chỉ đọc DB.
 * GitHub Actions dùng lệnh này để sao lưu DB production hằng ngày (.github/workflows/sao-luu.yml).
 */
void run(async () => {
  loadEnvConfig(process.cwd());
  const url = process.env.DATABASE_URL;
  if (!url) fail("Thiếu DATABASE_URL.");
  const file = process.argv[2] ?? "sao-luu.sql";
  const client = createClient({ url: url!, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  console.log(`DB nguồn: ${describeDatabase(url!)}`);
  const { sql, soDong } = await xuatSql(client);
  fs.writeFileSync(file, sql);
  const tong = Object.values(soDong).reduce((a, b) => a + b, 0);
  console.log(`✓ Đã xuất ${Object.keys(soDong).length} bảng, ${tong} dòng → ${file} (${(sql.length / 1024).toFixed(0)} KB)`);
});
