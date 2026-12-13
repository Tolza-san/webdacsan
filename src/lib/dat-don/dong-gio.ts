import { SO_LUONG_TOI_DA } from "@/lib/tien/tinh-tien-don";

/**
 * Phần giỏ hàng dùng ở trình duyệt (số trên biểu tượng giỏ có ở mọi trang): không import zod hay
 * danh mục hàng để không kéo thêm ~30KB JS vào mọi trang. Server vẫn kiểm bằng gioSchema (./gio.ts),
 * và gio.test.ts đối chiếu docGio với gioSchema.
 */

export const GIO_TOI_DA_DONG = 50;
export const SLUG_GIO_DAI_TOI_DA = 200;

export type DongGio =
  | { loai: "quy_cach"; dacSan: string; quyCach: string; soLuong: number }
  | { loai: "hop_qua"; hopQua: string; soLuong: number };

export const khoaDong = (d: DongGio) => (d.loai === "quy_cach" ? `qc:${d.dacSan}/${d.quyCach}` : `hq:${d.hopQua}`);

const laSlug = (v: unknown): v is string => typeof v === "string" && v.length <= SLUG_GIO_DAI_TOI_DA;

/** Đọc giỏ từ dữ liệu bất kỳ (localStorage): hợp lệ thì trả các dòng (bỏ trường thừa), sai thì null. */
export function docGio(x: unknown): DongGio[] | null {
  if (!Array.isArray(x) || x.length > GIO_TOI_DA_DONG) return null;
  const gio: DongGio[] = [];
  for (const d of x) {
    if (typeof d !== "object" || d === null) return null;
    const { loai, soLuong } = d as Record<string, unknown>;
    if (typeof soLuong !== "number" || !Number.isInteger(soLuong)) return null;
    if (loai === "quy_cach") {
      const { dacSan, quyCach } = d as Record<string, unknown>;
      if (!laSlug(dacSan) || !laSlug(quyCach)) return null;
      gio.push({ loai, dacSan, quyCach, soLuong });
    } else if (loai === "hop_qua") {
      const { hopQua } = d as Record<string, unknown>;
      if (!laSlug(hopQua)) return null;
      gio.push({ loai, hopQua, soLuong });
    } else return null;
  }
  return gio;
}

export type LoiDong = {
  khoa: string;
  ten: string;
  loai: "khong_ton_tai" | "ngung_ban" | "het_hang" | "khong_du_hang" | "so_luong_khong_hop_le";
  conLai?: number;
};

export const THONG_BAO_LOI_DONG: Record<LoiDong["loai"], (l: LoiDong) => string> = {
  khong_ton_tai: (l) => `${l.ten}: không còn trên cửa hàng.`,
  ngung_ban: (l) => `${l.ten}: tạm ngừng bán.`,
  het_hang: (l) => `${l.ten}: đã hết hàng.`,
  khong_du_hang: (l) => `${l.ten}: chỉ còn ${l.conLai} sản phẩm.`,
  so_luong_khong_hop_le: (l) => `${l.ten}: số lượng phải từ 1 đến ${SO_LUONG_TOI_DA}.`,
};
