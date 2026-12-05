import { lamTronXuongNghin, soNguyenKhongAm } from "./so-nguyen";

/** Một thành phần của Hộp quà, với giá, tồn kho và cân nặng hiện tại của Quy cách. */
export type ThanhPhanHopQua = {
  giaBan: number;
  soLuong: number;
  tonKho: number;
  canNangGram: number;
  /** Quy cách và Đặc sản của nó đều đang bán. */
  dangBan: boolean;
};

/** Giá mua lẻ = Σ(giá bán hiện tại × số lượng). Không dùng giá gốc. */
export function giaMuaLe(thanhPhan: readonly ThanhPhanHopQua[]): number {
  return thanhPhan.reduce(
    (tong, tp) => tong + soNguyenKhongAm(tp.giaBan, "giaBan") * soNguyenKhongAm(tp.soLuong, "soLuong"),
    0,
  );
}

/** Giá hộp = ⌊giá mua lẻ × (1 − phanTramGiam/100) / 1.000⌋ × 1.000. */
export function giaHop(thanhPhan: readonly ThanhPhanHopQua[], phanTramGiam: number): number {
  if (!Number.isInteger(phanTramGiam) || phanTramGiam < 0 || phanTramGiam > 100) {
    throw new RangeError(`phanTramGiam phải là số nguyên 0–100, nhận ${phanTramGiam}`);
  }
  // Nhân trước, chia sau để tránh sai số dấu phẩy động (vd. 0,9 × 245.000).
  return lamTronXuongNghin((giaMuaLe(thanhPhan) * (100 - phanTramGiam)) / 100);
}

/**
 * Số hộp còn bán được = min ⌊tồn kho ÷ số lượng⌋ trên các thành phần.
 * Thành phần đang Ẩn tính là tồn kho 0; hộp không có thành phần thì không bán được.
 */
export function soHopConBan(thanhPhan: readonly ThanhPhanHopQua[]): number {
  if (thanhPhan.length === 0) return 0;
  return Math.min(
    ...thanhPhan.map((tp) =>
      tp.dangBan
        ? Math.floor(soNguyenKhongAm(tp.tonKho, "tonKho") / Math.max(1, tp.soLuong))
        : 0,
    ),
  );
}

/** Cân nặng hộp = Σ(cân nặng Quy cách × số lượng) + cân nặng vỏ hộp. */
export function canNangHop(thanhPhan: readonly ThanhPhanHopQua[], canNangVoGram: number): number {
  return thanhPhan.reduce(
    (tong, tp) => tong + soNguyenKhongAm(tp.canNangGram, "canNangGram") * tp.soLuong,
    soNguyenKhongAm(canNangVoGram, "canNangVoGram"),
  );
}
