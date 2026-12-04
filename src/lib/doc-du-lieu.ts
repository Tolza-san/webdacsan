import "server-only";
import { desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db";
import { cauHinhCuaHang, phienBanChinhSach } from "@/db/schema";
import type { TrangChinhSach } from "@/lib/chinh-sach";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";

/**
 * Đọc dữ liệu cho các trang bán hàng, có cache (`use cache`). Dữ liệu này chỉ đổi khi
 * admin sửa; bước 5 gọi revalidateTag/updateTag với các tag dưới đây sau mỗi lần ghi.
 */
export const TAG = {
  danhMucHang: "danh-muc-hang",
  cauHinh: "cau-hinh",
  chinhSach: "chinh-sach",
} as const;

export async function layDanhMucHang() {
  "use cache";
  cacheLife("max");
  cacheTag(TAG.danhMucHang);
  return taiDanhMucHang(getDb());
}

export async function layCauHinh() {
  "use cache";
  cacheLife("max");
  cacheTag(TAG.cauHinh);
  const [cauHinh] = await getDb().select().from(cauHinhCuaHang).where(eq(cauHinhCuaHang.id, 1));
  if (!cauHinh) {
    throw new Error("Chưa có Cấu hình cửa hàng trong DB. Chạy `pnpm db:seed` (hoặc `pnpm db:reset`).");
  }
  return cauHinh;
}

export type CauHinh = Awaited<ReturnType<typeof layCauHinh>>;

/** Phiên bản chính sách hiện hành (số phiên bản lớn nhất) của một trang. */
export async function layChinhSach(trang: TrangChinhSach) {
  "use cache";
  cacheLife("max");
  cacheTag(TAG.chinhSach);
  const [ban] = await getDb()
    .select()
    .from(phienBanChinhSach)
    .where(eq(phienBanChinhSach.trang, trang))
    .orderBy(desc(phienBanChinhSach.soPhienBan))
    .limit(1);
  return ban ?? null;
}
