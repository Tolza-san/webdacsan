/**
 * Tiền (VND) và cân nặng (gram) luôn là số nguyên không âm. Gặp giá trị khác là lỗi
 * lập trình (dữ liệu hỏng hoặc chưa kiểm tra đầu vào), nên ném RangeError thay vì làm tròn.
 */
export function soNguyenKhongAm(giaTri: number, ten: string): number {
  if (!Number.isSafeInteger(giaTri) || giaTri < 0) {
    throw new RangeError(`${ten} phải là số nguyên không âm, nhận ${giaTri}`);
  }
  return giaTri;
}

/** Làm tròn xuống tới bội của 1.000đ. */
export function lamTronXuongNghin(soTien: number): number {
  return Math.floor(soTien / 1_000) * 1_000;
}
