import type { TrangThaiBan } from "@/db/schema";

/**
 * Điều kiện để Đặc sản chuyển sang Đang bán (mục 3.1): đủ nhãn bắt buộc (NĐ 37/2026), có câu chuyện,
 * ít nhất 1 ảnh, ít nhất 1 Quy cách đang bán đủ trường bắt buộc. Hàm thuần, dùng cả ở form (xem
 * trực tiếp) lẫn server action (chặn thật); nhận dữ liệu dở dang của form.
 */

export const NHAN_BAT_BUOC = [
  ["tenHangHoa", "tên hàng hoá"],
  ["thanhPhan", "thành phần"],
  ["xuatXu", "xuất xứ"],
  ["donViChiuTrachNhiem", "đơn vị chịu trách nhiệm"],
  ["diaChiDonVi", "địa chỉ đơn vị chịu trách nhiệm"],
  ["hanSuDung", "hạn sử dụng"],
  ["huongDanSuDung", "hướng dẫn sử dụng"],
  ["huongDanBaoQuan", "hướng dẫn bảo quản"],
] as const;

export type KhoaNhanBatBuoc = (typeof NHAN_BAT_BUOC)[number][0];

export type DacSanCanKiemTra = {
  cauChuyen?: string | null;
  nhan: Partial<Record<KhoaNhanBatBuoc, string | null>> & Record<string, string | null | undefined>;
  anh: readonly unknown[];
  quyCach: readonly {
    ten?: string | null;
    slug?: string | null;
    khoiLuongTinh?: string | null;
    giaBan?: number | null;
    canNangGram?: number | null;
    tonKho?: number | null;
    trangThai: TrangThaiBan;
  }[];
};

const coChu = (s: string | null | undefined) => typeof s === "string" && s.trim() !== "";
const soDuong = (n: number | null | undefined) => typeof n === "number" && Number.isSafeInteger(n) && n > 0;
const soKhongAm = (n: number | null | undefined) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;

export const THIEU_QUY_CACH =
  "Ít nhất 1 Quy cách đang bán đủ tên, slug, khối lượng tịnh, giá bán, cân nặng, tồn kho";

/** Danh sách trường còn thiếu (nhãn đọc được), rỗng nghĩa là đủ điều kiện Đang bán. */
export function truongConThieu(ds: DacSanCanKiemTra): string[] {
  const thieu: string[] = [];
  for (const [khoa, ten] of NHAN_BAT_BUOC) {
    if (!coChu(ds.nhan[khoa])) thieu.push(`Nhãn: ${ten}`);
  }
  if (!coChu(ds.cauChuyen)) thieu.push("Câu chuyện");
  if (ds.anh.length === 0) thieu.push("Ít nhất 1 ảnh");
  const coQuyCachDu = ds.quyCach.some(
    (q) =>
      q.trangThai === "dang_ban" &&
      coChu(q.ten) &&
      coChu(q.slug) &&
      coChu(q.khoiLuongTinh) &&
      soDuong(q.giaBan) &&
      soDuong(q.canNangGram) &&
      soKhongAm(q.tonKho),
  );
  if (!coQuyCachDu) thieu.push(THIEU_QUY_CACH);
  return thieu;
}
