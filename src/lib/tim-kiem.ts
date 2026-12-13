import { boDau } from "@/lib/slug";

/** So khớp từ khoá dùng chung cho trang Tìm kiếm (server) và gợi ý khi gõ (trình duyệt). */

export const TU_KHOA_DAI_TOI_DA = 100;

/** Tách từ khoá thành các từ đã bỏ dấu, chữ thường. Rỗng khi chỉ có khoảng trắng. */
export function tachTuKhoa(tuKhoa: string): string[] {
  return boDau(tuKhoa.slice(0, TU_KHOA_DAI_TOI_DA)).split(/\s+/).filter(Boolean);
}

/** Chuỗi để so khớp của một mục: nối các phần, bỏ dấu một lần. */
export const chuoiTim = (...phan: string[]) => boDau(phan.join(" "));

/** Mọi từ phải có mặt (thứ tự nào cũng được, khớp một phần từ). */
export const khopTuKhoa = (tu: string[], chuoi: string) => tu.length > 0 && tu.every((t) => chuoi.includes(t));

/** Một mục trong danh sách gợi ý gửi xuống trình duyệt. */
export type MucGoiY = { ten: string; duongDan: string; loai: "Đặc sản" | "Hộp quà"; phu: string; chuoi: string };

/** Gợi ý cho từ khoá: Hộp quà trước, rồi Đặc sản, tối đa `toiDa` mục. */
export function locGoiY(chiMuc: MucGoiY[], tuKhoa: string, toiDa = 6): MucGoiY[] {
  const tu = tachTuKhoa(tuKhoa);
  if (tu.length === 0) return [];
  const khop = chiMuc.filter((m) => khopTuKhoa(tu, m.chuoi));
  return [...khop.filter((m) => m.loai === "Hộp quà"), ...khop.filter((m) => m.loai === "Đặc sản")].slice(0, toiDa);
}
