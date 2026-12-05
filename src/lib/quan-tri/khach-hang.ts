import { sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db";
import { chuanHoaSdt } from "@/lib/sdt";

/**
 * Màn Khách hàng của admin (mục 12): danh sách gom theo email, từ đơn hàng và tài khoản.
 *
 * - Email so sánh theo chữ thường.
 * - Tên và SĐT: của đơn mới nhất; khách chưa có đơn thì lấy từ tài khoản.
 * - Số đơn: mọi đơn, kể cả đã huỷ.
 * - Tổng chi tiêu: tổng `tongTien` của các đơn Đã thanh toán, cùng nghĩa với Doanh thu
 *   (GLOSSARY): đơn Đã hoàn tiền và Chưa thanh toán không được tính.
 * - Nhận khuyến mãi: bản ghi đồng ý loại `khuyen_mai` mới nhất theo email; chưa có bản ghi
 *   thì theo cờ trên tài khoản; mặc định không.
 * - Tài khoản admin không phải khách: bị bỏ qua (kể cả đơn mang email đó).
 * - Sắp xếp: đơn gần nhất trước; khách chưa có đơn xếp theo ngày tạo tài khoản.
 */

export const SO_KHACH_MOI_TRANG = 50;

export type KhachHang = {
  email: string;
  hoTen: string | null;
  sdt: string | null;
  coTaiKhoan: boolean;
  soDon: number;
  tongChiTieu: number;
  nhanKhuyenMai: boolean;
  /** Đơn gần nhất, null nếu chưa có đơn. */
  donGanNhat: Date | null;
  /** Đã yêu cầu xoá dữ liệu, còn đơn chưa kết thúc đang chờ ẩn danh. */
  choAnDanh: boolean;
};

type Dong = {
  email: string;
  ho_ten: string | null;
  sdt: string | null;
  co_tai_khoan: number;
  so_don: number;
  tong_chi_tieu: number;
  nhan_khuyen_mai: number;
  don_gan_nhat: number | null;
  cho_an_danh: number;
  thu_tu: number;
};

/** Thoát ký tự đặc biệt của LIKE (giống danh-sach.ts). */
const thoatLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

const CTE = sql`
  WITH don AS (
    SELECT lower(email) AS e, ho_ten, sdt, tao_luc, tong_tien, trang_thai_thanh_toan, cho_an_danh,
      ROW_NUMBER() OVER (PARTITION BY lower(email) ORDER BY tao_luc DESC, id DESC) AS rn
    FROM don_hang
    WHERE an_danh_luc IS NULL -- đơn đã ẩn danh không còn thuộc khách nào
  ),
  tong_don AS (
    SELECT e, COUNT(*) AS so_don,
      COALESCE(SUM(CASE WHEN trang_thai_thanh_toan = 'da_thanh_toan' THEN tong_tien ELSE 0 END), 0) AS tong_chi_tieu,
      MAX(tao_luc) AS don_gan_nhat,
      MAX(cho_an_danh) AS cho_an_danh
    FROM don GROUP BY e
  ),
  tk AS (
    SELECT lower(email) AS e, ho_ten, sdt, nhan_khuyen_mai, created_at, vai_tro FROM user
  ),
  dong_y AS (
    SELECT lower(email) AS e, dong_y,
      ROW_NUMBER() OVER (PARTITION BY lower(email) ORDER BY thoi_diem DESC, id DESC) AS rn
    FROM ban_ghi_dong_y WHERE loai = 'khuyen_mai'
  ),
  ds AS (SELECT e FROM tong_don UNION SELECT e FROM tk),
  khach AS (
    SELECT ds.e AS email,
      CASE WHEN tong_don.e IS NOT NULL THEN moi.ho_ten ELSE tk.ho_ten END AS ho_ten,
      CASE WHEN tong_don.e IS NOT NULL THEN moi.sdt ELSE tk.sdt END AS sdt,
      tk.e IS NOT NULL AS co_tai_khoan,
      COALESCE(tong_don.so_don, 0) AS so_don,
      COALESCE(tong_don.tong_chi_tieu, 0) AS tong_chi_tieu,
      COALESCE(dong_y.dong_y, tk.nhan_khuyen_mai, 0) AS nhan_khuyen_mai,
      tong_don.don_gan_nhat AS don_gan_nhat,
      COALESCE(tong_don.cho_an_danh, 0) AS cho_an_danh,
      COALESCE(tong_don.don_gan_nhat, tk.created_at, 0) AS thu_tu
    FROM ds
    LEFT JOIN tong_don ON tong_don.e = ds.e
    LEFT JOIN don AS moi ON moi.e = ds.e AND moi.rn = 1
    LEFT JOIN tk ON tk.e = ds.e
    LEFT JOIN dong_y ON dong_y.e = ds.e AND dong_y.rn = 1
    WHERE tk.vai_tro IS NULL OR tk.vai_tro <> 'admin'
  )
`;

function dieuKienTim(q?: string): SQL {
  const tu = q?.trim().slice(0, 100);
  if (!tu) return sql`1 = 1`;
  const mau = `%${thoatLike(tu)}%`;
  const sdt = chuanHoaSdt(tu);
  const so = tu.replace(/\D/g, "");
  const theoSdt = sdt ? sql`sdt = ${sdt}` : so ? sql`sdt LIKE ${`%${so}%`}` : sql`0`;
  return sql`(email LIKE ${mau.toLowerCase()} ESCAPE '\\' OR ho_ten LIKE ${mau} ESCAPE '\\' OR ${theoSdt})`;
}

export async function danhSachKhachHang(db: Db, boLoc: { q?: string; trang?: number }) {
  const trang = Math.max(1, Math.floor(boLoc.trang ?? 1));
  const where = dieuKienTim(boLoc.q);
  const [dong, [dem]] = await Promise.all([
    db.all<Dong>(sql`${CTE} SELECT * FROM khach WHERE ${where}
      ORDER BY thu_tu DESC, email LIMIT ${SO_KHACH_MOI_TRANG} OFFSET ${(trang - 1) * SO_KHACH_MOI_TRANG}`),
    db.all<{ tong: number }>(sql`${CTE} SELECT COUNT(*) AS tong FROM khach WHERE ${where}`),
  ]);
  const khach: KhachHang[] = dong.map((d) => ({
    email: d.email,
    hoTen: d.ho_ten,
    sdt: d.sdt,
    coTaiKhoan: !!d.co_tai_khoan,
    soDon: Number(d.so_don),
    tongChiTieu: Number(d.tong_chi_tieu),
    nhanKhuyenMai: !!d.nhan_khuyen_mai,
    donGanNhat: d.don_gan_nhat == null ? null : new Date(Number(d.don_gan_nhat) * 1000),
    choAnDanh: !!d.cho_an_danh,
  }));
  return { khach, tong: Number(dem?.tong ?? 0), trang };
}
