import type { Client, InValue } from "@libsql/client";

/**
 * Xuất toàn bộ DB thành file SQL (giống `.dump` của sqlite3): CREATE TABLE, INSERT từng dòng,
 * rồi CREATE INDEX/TRIGGER. Khôi phục: `sqlite3 moi.db < sao-luu.sql`, hoặc
 * `turso db create <tên> --from-dump sao-luu.sql`. Dùng cho sao lưu hằng ngày (mục 16).
 */

function giaTriSql(v: InValue | ArrayBuffer | null | undefined): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  if (typeof v === "bigint") return v.toString();
  if (typeof v === "boolean") return v ? "1" : "0";
  if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) {
    const buf = Buffer.from(v instanceof ArrayBuffer ? v : (v as Uint8Array).buffer);
    return `X'${buf.toString("hex")}'`;
  }
  if (v instanceof Date) return String(Math.floor(v.getTime() / 1000));
  return `'${String(v).replaceAll("'", "''")}'`;
}

const tenSql = (ten: string) => `"${ten.replaceAll('"', '""')}"`;

export async function xuatSql(client: Client): Promise<{ sql: string; soDong: Record<string, number> }> {
  const doiTuong = await client.execute(
    "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY CASE type WHEN 'table' THEN 0 ELSE 1 END, name",
  );
  const dong: string[] = ["PRAGMA foreign_keys=OFF;", "BEGIN TRANSACTION;"];
  const sau: string[] = [];
  const soDong: Record<string, number> = {};

  for (const r of doiTuong.rows) {
    const loai = String(r.type);
    const ten = String(r.name);
    if (loai !== "table") {
      sau.push(`${r.sql};`);
      continue;
    }
    dong.push(`${r.sql};`);
    const du = await client.execute(`SELECT * FROM ${tenSql(ten)}`);
    soDong[ten] = du.rows.length;
    const cot = du.columns.map(tenSql).join(",");
    for (const row of du.rows) {
      dong.push(`INSERT INTO ${tenSql(ten)} (${cot}) VALUES (${du.columns.map((_, i) => giaTriSql(row[i])).join(",")});`);
    }
  }
  // sqlite_sequence giữ bộ đếm AUTOINCREMENT: khôi phục để id mới không trùng id đã dùng.
  const seq = await client.execute("SELECT name FROM sqlite_master WHERE name = 'sqlite_sequence'");
  if (seq.rows.length > 0) {
    const s = await client.execute("SELECT name, seq FROM sqlite_sequence");
    for (const r of s.rows) dong.push(`INSERT INTO sqlite_sequence (name, seq) VALUES (${giaTriSql(r.name)},${giaTriSql(r.seq)});`);
  }
  dong.push(...sau, "COMMIT;", "PRAGMA foreign_keys=ON;");
  return { sql: `${dong.join("\n")}\n`, soDong };
}
