import type { KetQuaDoiSoat, PhuongThuc, TrangThaiDon, TrangThaiThanhToan } from "@/db/schema";
import { dinhDangTien } from "@/lib/dinh-dang";

/** Tách Mã đơn từ mã thanh toán hoặc nội dung chuyển khoản (mục 6.2 bước 4). */
export function tachMaDon(noiDung: string, maThanhToan: string | null): string | null {
  for (const nguon of [maThanhToan ?? "", noiDung]) {
    const m = nguon.toUpperCase().match(/DS[A-Z0-9]{6}/);
    if (m) return m[0];
  }
  return null;
}

export type DonDoiSoat = {
  phuongThuc: PhuongThuc;
  trangThaiDon: TrangThaiDon;
  trangThaiThanhToan: TrangThaiThanhToan;
  tongTien: number;
};

/** Phân loại đối soát (mục 6.2 bước 5). */
export function phanLoaiGiaoDich(don: DonDoiSoat | null, soTien: number): { ketQua: Exclude<KetQuaDoiSoat, "trung">; ghiChu: string | null } {
  if (!don) return { ketQua: "chua_khop", ghiChu: "Không tìm thấy đơn theo nội dung chuyển khoản" };
  const choTra = don.phuongThuc === "vietqr" && don.trangThaiThanhToan === "chua_thanh_toan" && don.trangThaiDon === "cho_xac_nhan";
  if (choTra && soTien >= don.tongTien) {
    return { ketQua: "tu_xac_nhan", ghiChu: soTien > don.tongTien ? `Thừa ${dinhDangTien(soTien - don.tongTien)}` : null };
  }
  let lyDo: string;
  if (don.phuongThuc !== "vietqr") lyDo = "Đơn COD nhận chuyển khoản";
  else if (don.trangThaiDon === "da_huy") lyDo = "Tiền về sau khi đơn đã huỷ";
  else if (don.trangThaiThanhToan !== "chua_thanh_toan") lyDo = "Đơn đã được thanh toán trước đó";
  else lyDo = `Thiếu ${dinhDangTien(don.tongTien - soTien)} (nhận ${dinhDangTien(soTien)} / cần ${dinhDangTien(don.tongTien)})`;
  return { ketQua: "can_kiem_tra", ghiChu: lyDo };
}
