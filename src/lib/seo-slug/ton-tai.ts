import type { DanhMucHang } from "@/lib/danh-muc-hang/tai";
import { chiTietDacSan, chiTietHopQua, trangDanhMuc, trangDiaDanh } from "@/lib/danh-muc-hang/xem";
import { TIEN_TO, type LoaiSlug } from "./slug-cu";

/**
 * Trang có slug nào mở được. Proxy dùng tập này để trả 404 thật trước khi render: với Cache Components
 * khung trang đã gửi đi (mã 200) trước khi `notFound()` trong trang kịp chạy (soft 404).
 * Dùng đúng các hàm mà trang dùng để quyết định notFound, nên hai bên không lệch nhau.
 */
export type TapDuongDan = Set<string>;

export function dungTapDuongDan(dm: DanhMucHang): TapDuongDan {
  const tap = new Set<string>();
  const them = (loai: LoaiSlug, slugs: string[], coTrang: (slug: string) => unknown) => {
    for (const s of slugs) if (coTrang(s)) tap.add(TIEN_TO[loai] + s);
  };
  them("dac_san", dm.dacSan.map((x) => x.slug), (s) => chiTietDacSan(dm, s));
  them("hop_qua", dm.hopQua.map((x) => x.slug), (s) => chiTietHopQua(dm, s));
  them("danh_muc", dm.danhMuc.map((x) => x.slug), (s) => trangDanhMuc(dm, s));
  them("dia_danh", dm.diaDanh.map((x) => x.slug), (s) => trangDiaDanh(dm, s));
  return tap;
}

/** Đường dẫn dạng /<loại>/<slug> mà không có trang. Đường dẫn khác (không phải trang slug) trả false. */
export function khongCoTrang(tap: TapDuongDan, duongDan: string): boolean {
  const sach = duongDan.replace(/\/+$/, "");
  const laTrangSlug = Object.values(TIEN_TO).some((t) => sach.startsWith(t) && sach.length > t.length && !sach.slice(t.length).includes("/"));
  if (!laTrangSlug) return false;
  // Slug trong URL có thể bị mã hoá (chữ có dấu); slug thật luôn là ASCII nên giải mã lỗi = không có.
  let giaiMa: string;
  try {
    giaiMa = decodeURIComponent(sach);
  } catch {
    return true;
  }
  return !tap.has(giaiMa);
}
