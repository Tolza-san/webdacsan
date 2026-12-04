import path from "node:path";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/libsql/migrator";
import type { Db } from "./index";
import { cauHinhCuaHang } from "./schema";

/** Các tác vụ DB dùng chung cho script `db:*` và test (mục 15.2 của đặc tả). */

const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

export async function applyMigrations(db: Db): Promise<void> {
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
}

/** Xoá mọi bảng, kể cả bảng theo dõi migration, để `db:reset` chạy lại từ đầu. */
export async function dropAllTables(db: Db): Promise<void> {
  const tables = await db.all<{ name: string }>(
    sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`,
  );
  await db.run(sql`PRAGMA foreign_keys = OFF`);
  for (const { name } of tables) {
    await db.run(sql.raw(`DROP TABLE IF EXISTS "${name.replaceAll('"', '""')}"`));
  }
  await db.run(sql`PRAGMA foreign_keys = ON`);
}

/**
 * Dữ liệu mẫu. Chạy nhiều lần vẫn an toàn (không tạo trùng).
 * Bước 1 chỉ có Cấu hình cửa hàng; bước 3 trở đi thêm sản phẩm, tài khoản, đơn mẫu.
 */
export async function seed(db: Db): Promise<void> {
  await db
    .insert(cauHinhCuaHang)
    .values({
      id: 1,
      tenCuaHang: "Đặc Sản Quê Nhà",
      khauHieu: "Quà quê ba miền, gói trọn trong từng hộp quà",
      nhanDon: true,
    })
    .onConflictDoNothing({ target: cauHinhCuaHang.id });
}
