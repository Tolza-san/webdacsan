import { and, asc, count, eq, gte, lte, sum, type SQL } from "drizzle-orm";
import type { Db } from "@/db";
import { dacSan, donHang, giaoDichChuyenKhoan, quyCach } from "@/db/schema";
import { DIEU_KIEN_TAB } from "@/lib/don-hang/danh-sach";

/** Màn Tổng quan của admin (mục 12): Việc cần xử lý, cảnh báo sắp hết hàng, Doanh thu. */

const MOT_NGAY = 86_400_000;
const LECH_VN = 7 * 3_600_000; // Việt Nam là UTC+7, không có giờ mùa hè.

/** 00:00 giờ Việt Nam của ngày chứa `bayGio`, lùi thêm `lui` ngày; trả về dạng UTC. */
export function dauNgayVN(bayGio: Date, lui = 0): Date {
  const ngayVN = Math.floor((bayGio.getTime() + LECH_VN) / MOT_NGAY);
  return new Date((ngayVN - lui) * MOT_NGAY - LECH_VN);
}

/** Mốc bắt đầu của "hôm nay", "7 ngày", "30 ngày" (đều tính cả hôm nay). */
export function khoangDoanhThu(bayGio: Date) {
  return { homNay: dauNgayVN(bayGio), bayNgay: dauNgayVN(bayGio, 6), baMuoiNgay: dauNgayVN(bayGio, 29) };
}

export type SoDoanhThu = { tien: number; soDon: number };

/**
 * Doanh thu (GLOSSARY, mục 5.3): tổng `tongTien` của đơn Đã thanh toán, tính theo `ngayThanhToan`.
 * Đơn Đã hoàn tiền tự bị loại vì trạng thái thanh toán không còn là Đã thanh toán.
 * Đơn đã huỷ nhưng chưa hoàn tiền (Chờ hoàn tiền) vẫn được tính cho tới khi admin ghi nhận hoàn tiền.
 */
export async function tinhDoanhThu(db: Db, bayGio: Date): Promise<Record<keyof ReturnType<typeof khoangDoanhThu>, SoDoanhThu>> {
  const k = khoangDoanhThu(bayGio);
  const mot = async (tu: Date): Promise<SoDoanhThu> => {
    const [r] = await db
      .select({ tien: sum(donHang.tongTien), soDon: count() })
      .from(donHang)
      .where(and(eq(donHang.trangThaiThanhToan, "da_thanh_toan"), gte(donHang.ngayThanhToan, tu)));
    return { tien: Number(r?.tien ?? 0), soDon: r?.soDon ?? 0 };
  };
  const [homNay, bayNgay, baMuoiNgay] = await Promise.all([mot(k.homNay), mot(k.bayNgay), mot(k.baMuoiNgay)]);
  return { homNay, bayNgay, baMuoiNgay };
}

/** Số việc cần xử lý; điều kiện dùng chung với các tab của danh sách đơn để hai nơi luôn khớp. */
export async function viecCanXuLy(db: Db) {
  const dem = async (where: SQL | undefined) => {
    const [{ n }] = await db.select({ n: count() }).from(donHang).where(where);
    return n;
  };
  const [choXacNhan, dangChuanBi, canKiemTra, choHoanTien, [{ giaoDichChuaKhop }]] = await Promise.all([
    dem(DIEU_KIEN_TAB.cho_xac_nhan),
    dem(DIEU_KIEN_TAB.dang_chuan_bi),
    dem(DIEU_KIEN_TAB.can_kiem_tra),
    dem(DIEU_KIEN_TAB.cho_hoan_tien),
    db.select({ giaoDichChuaKhop: count() }).from(giaoDichChuyenKhoan).where(eq(giaoDichChuyenKhoan.ketQua, "chua_khop")),
  ]);
  return { choXacNhan, dangChuanBi, canKiemTra, giaoDichChuaKhop, choHoanTien };
}

/** Quy cách đang bán (của Đặc sản đang bán) có tồn kho ≤ ngưỡng; hết hàng xếp trước. */
export async function sapHetHang(db: Db, nguong: number) {
  return db
    .select({
      quyCachId: quyCach.id,
      quyCachTen: quyCach.ten,
      tonKho: quyCach.tonKho,
      dacSanId: dacSan.id,
      dacSanTen: dacSan.ten,
    })
    .from(quyCach)
    .innerJoin(dacSan, eq(dacSan.id, quyCach.dacSanId))
    .where(and(eq(quyCach.trangThai, "dang_ban"), eq(dacSan.trangThai, "dang_ban"), lte(quyCach.tonKho, nguong)))
    .orderBy(asc(quyCach.tonKho), asc(dacSan.ten), asc(quyCach.thuTu));
}
