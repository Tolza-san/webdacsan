import { desc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { phienBanChinhSach } from "@/db/schema";
import { DO_DAI_TOI_DA_CHINH_SACH as DO_DAI_TOI_DA, TRANG_CHINH_SACH, type TrangChinhSach } from "@/lib/chinh-sach";

/**
 * Soạn và xuất bản Phiên bản chính sách (mục 10.3). Cố ý không có hàm sửa/xoá: phiên bản đã
 * xuất bản là bằng chứng khách đã đồng ý với nội dung nào (Bản ghi đồng ý trỏ tới id phiên bản).
 */

export type KetQuaXuatBan = { ok: true; soPhienBan: number } | { ok: false; loi: string };

export function laTrangChinhSach(trang: unknown): trang is TrangChinhSach {
  return TRANG_CHINH_SACH.some((t) => t.trang === trang);
}

/** Đoạn URL admin của một trang: `dieu_khoan` ↔ `dieu-khoan`. */
export const sangDoanUrl = (trang: TrangChinhSach) => trang.replaceAll("_", "-");
export function trangTuDoanUrl(doan: string): TrangChinhSach | null {
  const trang = doan.replaceAll("-", "_");
  return laTrangChinhSach(trang) ? trang : null;
}

/** Link công khai tới một phiên bản cụ thể; "Giới thiệu" chưa có trang theo phiên bản nên null. */
export function linkPhienBan(trang: TrangChinhSach, so: number): string | null {
  const t = TRANG_CHINH_SACH.find((x) => x.trang === trang)!;
  return t.duongDan.startsWith("/chinh-sach/") ? `${t.duongDan}/phien-ban/${so}` : null;
}

/** Mỗi trang: phiên bản hiện hành (số lớn nhất), ngày hiệu lực và tổng số phiên bản. */
export async function danhSachChinhSach(db: Db) {
  const dong = await db
    .select({
      trang: phienBanChinhSach.trang,
      soPhienBan: sql<number>`max(${phienBanChinhSach.soPhienBan})`,
      soLuong: sql<number>`count(*)`,
    })
    .from(phienBanChinhSach)
    .groupBy(phienBanChinhSach.trang);
  const hienHanh = await Promise.all(dong.map((d) => phienBanHienHanh(db, d.trang)));
  return TRANG_CHINH_SACH.map((t) => {
    const d = dong.find((x) => x.trang === t.trang);
    const ban = hienHanh.find((x) => x?.trang === t.trang);
    return {
      ...t,
      soPhienBan: d?.soPhienBan ?? null,
      ngayHieuLuc: ban?.ngayHieuLuc ?? null,
      soLuong: d?.soLuong ?? 0,
    };
  });
}

export async function phienBanHienHanh(db: Db, trang: TrangChinhSach) {
  const [ban] = await db
    .select()
    .from(phienBanChinhSach)
    .where(eq(phienBanChinhSach.trang, trang))
    .orderBy(desc(phienBanChinhSach.soPhienBan))
    .limit(1);
  return ban ?? null;
}

/** Các phiên bản của một trang, mới nhất trước (không kèm nội dung cho nhẹ). */
export async function lichSuPhienBan(db: Db, trang: TrangChinhSach) {
  return db
    .select({
      id: phienBanChinhSach.id,
      soPhienBan: phienBanChinhSach.soPhienBan,
      ngayHieuLuc: phienBanChinhSach.ngayHieuLuc,
      taoLuc: phienBanChinhSach.taoLuc,
    })
    .from(phienBanChinhSach)
    .where(eq(phienBanChinhSach.trang, trang))
    .orderBy(desc(phienBanChinhSach.soPhienBan));
}

/**
 * Xuất bản phiên bản mới (= số lớn nhất + 1), có hiệu lực ngay từ `bayGio`. Không hỗ trợ hẹn
 * ngày hiệu lực trong tương lai để "phiên bản hiện hành = số lớn nhất" luôn đúng.
 */
export async function xuatBanPhienBan(db: Db, trang: unknown, noiDung: unknown, bayGio: Date): Promise<KetQuaXuatBan> {
  if (!laTrangChinhSach(trang)) return { ok: false, loi: "Trang chính sách không hợp lệ." };
  if (typeof noiDung !== "string") return { ok: false, loi: "Nội dung không hợp lệ." };
  const nd = noiDung.trim();
  if (!nd) return { ok: false, loi: "Nội dung không được để trống." };
  if (nd.length > DO_DAI_TOI_DA) {
    return { ok: false, loi: `Nội dung quá dài (tối đa ${DO_DAI_TOI_DA.toLocaleString("vi-VN")} ký tự).` };
  }
  const hienTai = await phienBanHienHanh(db, trang);
  if (hienTai && hienTai.noiDung.trim() === nd) return { ok: false, loi: "Nội dung giống phiên bản hiện hành." };
  const soPhienBan = (hienTai?.soPhienBan ?? 0) + 1;
  try {
    await db.insert(phienBanChinhSach).values({ trang, soPhienBan, ngayHieuLuc: bayGio, noiDung: nd });
  } catch (e) {
    // Hai admin xuất bản cùng lúc: khoá duy nhất (trang, soPhienBan) chặn bản thứ hai.
    const chu = String((e as { cause?: unknown })?.cause ?? e) + String(e);
    if (chu.includes("UNIQUE")) {
      return { ok: false, loi: "Vừa có người xuất bản phiên bản khác. Tải lại trang để xem rồi thử lại." };
    }
    throw e;
  }
  return { ok: true, soPhienBan };
}
