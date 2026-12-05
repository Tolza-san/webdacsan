import { lamTronXuongNghin, soNguyenKhongAm } from "./so-nguyen";

export type LoaiMaGiamGia = "phan_tram" | "so_tien" | "mien_ship";

/** Các trường của Mã giảm giá cần cho việc kiểm tra và tính tiền (mục 3.2 của đặc tả). */
export type MaGiamGia = {
  ma: string;
  loai: LoaiMaGiamGia;
  /** phan_tram: số % (1–100); so_tien: số đồng; mien_ship: bỏ qua. */
  giaTri: number;
  mucTran: number | null;
  donToiThieu: number | null;
  batDau: Date | null;
  ketThuc: Date | null;
  tongLuotToiDa: number | null;
  moiSdtMotLan: boolean;
  trangThai: "bat" | "tat";
  /** Số đơn chưa huỷ đang dùng mã. */
  daDung: number;
};

export type LyDoMaKhongHopLe =
  | "khong_ton_tai"
  | "chua_hieu_luc"
  | "het_han"
  | "chua_dat_don_toi_thieu"
  | "het_luot"
  | "sdt_da_dung";

export const THONG_BAO_LOI_MA: Record<LyDoMaKhongHopLe, string> = {
  khong_ton_tai: "Mã giảm giá không tồn tại.",
  chua_hieu_luc: "Mã giảm giá chưa đến thời gian áp dụng.",
  het_han: "Mã giảm giá đã hết hạn.",
  chua_dat_don_toi_thieu: "Đơn hàng chưa đạt giá trị tối thiểu để dùng mã này.",
  het_luot: "Mã giảm giá đã hết lượt sử dụng.",
  sdt_da_dung: "Số điện thoại này đã dùng mã giảm giá này.",
};

/** Mã chỉ gồm chữ in hoa không dấu và số; so sánh không phân biệt hoa thường. */
export function chuanHoaMa(nhap: string): string | null {
  const ma = nhap.trim().toUpperCase();
  return /^[A-Z0-9]+$/.test(ma) ? ma : null;
}

/**
 * Kiểm tra theo thứ tự ở mục 4.3. Mã đang Tắt báo "không tồn tại" để không lộ mã cũ.
 * `sdtDaDung`: SĐT (đã chuẩn hoá) đã có đơn chưa huỷ dùng mã này; nơi gọi tra trong DB.
 */
export function kiemTraMaGiamGia(
  ma: MaGiamGia | undefined,
  boiCanh: { tienHang: number; bayGio: Date; sdtDaDung: boolean },
): { ok: true } | { ok: false; lyDo: LyDoMaKhongHopLe } {
  const loi = (lyDo: LyDoMaKhongHopLe) => ({ ok: false as const, lyDo });
  const { tienHang, bayGio, sdtDaDung } = boiCanh;

  if (!ma || ma.trangThai !== "bat") return loi("khong_ton_tai");
  if (ma.batDau && bayGio < ma.batDau) return loi("chua_hieu_luc");
  if (ma.ketThuc && bayGio > ma.ketThuc) return loi("het_han");
  if (ma.donToiThieu !== null && tienHang < ma.donToiThieu) return loi("chua_dat_don_toi_thieu");
  if (ma.tongLuotToiDa !== null && ma.daDung >= ma.tongLuotToiDa) return loi("het_luot");
  if (ma.moiSdtMotLan && sdtDaDung) return loi("sdt_da_dung");
  return { ok: true };
}

/** Tiền giảm của một mã đã hợp lệ; không bao giờ vượt quá tiền hàng. */
export function tinhTienGiam(ma: MaGiamGia, tienHang: number): number {
  soNguyenKhongAm(tienHang, "tienHang");
  switch (ma.loai) {
    case "mien_ship":
      return 0;
    case "so_tien":
      return Math.min(soNguyenKhongAm(ma.giaTri, "giaTri"), tienHang);
    case "phan_tram": {
      const giam = lamTronXuongNghin((tienHang * soNguyenKhongAm(ma.giaTri, "giaTri")) / 100);
      return Math.min(giam, ma.mucTran ?? Infinity, tienHang);
    }
  }
}
