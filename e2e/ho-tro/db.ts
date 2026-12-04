import { createClient } from "@libsql/client";

/** Truy cập trực tiếp e2e.db (cùng file với server) để đọc tồn kho, đổi Cấu hình cửa hàng. */
const URL_DB = process.env.DATABASE_URL ?? "file:e2e.db";

async function voiDb<T>(f: (db: ReturnType<typeof createClient>) => Promise<T>): Promise<T> {
  const db = createClient({ url: URL_DB });
  try {
    return await f(db);
  } finally {
    db.close();
  }
}

export const SLUG_DAC_SAN = "me-xung-hue";
export const SLUG_QUY_CACH = "hop-250g";

export function tonKho(dacSan = SLUG_DAC_SAN, quyCach = SLUG_QUY_CACH): Promise<number> {
  return voiDb(async (db) => {
    const kq = await db.execute({
      sql: `SELECT q.ton_kho AS n FROM quy_cach q JOIN dac_san d ON d.id = q.dac_san_id WHERE d.slug = ? AND q.slug = ?`,
      args: [dacSan, quyCach],
    });
    return Number(kq.rows[0].n);
  });
}

export function docNhanDon(): Promise<boolean> {
  return voiDb(async (db) => Boolean(Number((await db.execute("SELECT nhan_don AS n FROM cau_hinh_cua_hang WHERE id = 1")).rows[0].n)));
}

export function datNhanDon(bat: boolean): Promise<void> {
  return voiDb(async (db) => {
    await db.execute({ sql: "UPDATE cau_hinh_cua_hang SET nhan_don = ? WHERE id = 1", args: [bat ? 1 : 0] });
  });
}

export function trangThaiDon(maDon: string): Promise<{ trangThaiDon: string; trangThaiThanhToan: string }> {
  return voiDb(async (db) => {
    const kq = await db.execute({ sql: "SELECT trang_thai_don AS a, trang_thai_thanh_toan AS b FROM don_hang WHERE ma_don = ?", args: [maDon] });
    return { trangThaiDon: String(kq.rows[0].a), trangThaiThanhToan: String(kq.rows[0].b) };
  });
}

export function demDon(): Promise<number> {
  return voiDb(async (db) => Number((await db.execute("SELECT COUNT(*) AS n FROM don_hang")).rows[0].n));
}
