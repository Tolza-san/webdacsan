/** Kiểm tra tệp ảnh tải lên (mục 13): chỉ JPEG/PNG/WebP, tối đa 5 MB, nội dung khớp loại khai báo. */

export const KICH_THUOC_TOI_DA = 5 * 1024 * 1024;

const LOAI = {
  "image/jpeg": { duoi: "jpg", khop: (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": {
    duoi: "png",
    khop: (b: Uint8Array) => [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x),
  },
  "image/webp": {
    duoi: "webp",
    khop: (b: Uint8Array) =>
      [0x52, 0x49, 0x46, 0x46].every((x, i) => b[i] === x) && [0x57, 0x45, 0x42, 0x50].every((x, i) => b[i + 8] === x),
  },
} as const;

export type LoaiAnh = keyof typeof LOAI;

export function kiemTraTepAnh(
  loai: string,
  kichThuoc: number,
  dauTep: Uint8Array,
): { ok: true; duoi: string } | { ok: false; loi: string } {
  if (!(loai in LOAI)) return { ok: false, loi: "Chỉ nhận ảnh JPEG, PNG hoặc WebP." };
  if (kichThuoc <= 0) return { ok: false, loi: "Tệp rỗng." };
  if (kichThuoc > KICH_THUOC_TOI_DA) return { ok: false, loi: "Ảnh lớn hơn 5 MB." };
  const l = LOAI[loai as LoaiAnh];
  if (!l.khop(dauTep)) return { ok: false, loi: "Nội dung tệp không khớp loại ảnh." };
  return { ok: true, duoi: l.duoi };
}
