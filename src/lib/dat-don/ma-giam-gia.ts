import { and, eq, ne, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { donHang, maGiamGia } from "@/db/schema";
import { chuanHoaMa, type MaGiamGia } from "@/lib/tien/ma-giam-gia";

/** Tra Mã giảm giá theo chữ khách nhập (không phân biệt hoa thường). */
export async function timMaGiamGia(db: Db, nhap: string): Promise<(MaGiamGia & { id: number }) | undefined> {
  const ma = chuanHoaMa(nhap);
  if (!ma) return undefined;
  const [r] = await db.select().from(maGiamGia).where(eq(maGiamGia.ma, ma));
  return r;
}

/** SĐT (đã chuẩn hoá) đã có đơn chưa huỷ dùng mã này chưa (mục 4.3, "mỗi SĐT một lần"). */
export async function sdtDaDungMa(db: Pick<Db, "select">, sdt: string, ma: string, boQuaDonId?: number): Promise<boolean> {
  const [r] = await db
    .select({ n: sql<number>`count(*)` })
    .from(donHang)
    .where(
      and(
        eq(donHang.sdt, sdt),
        ne(donHang.trangThaiDon, "da_huy"),
        sql`json_extract(${donHang.maGiamGia}, '$.ma') = ${ma}`,
        boQuaDonId !== undefined ? ne(donHang.id, boQuaDonId) : undefined,
      ),
    );
  return (r?.n ?? 0) > 0;
}
