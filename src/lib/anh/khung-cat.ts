/**
 * Tính khung cắt giữa ảnh theo tỉ lệ (4:5 cho Đặc sản/Hộp quà, 16:9 cho ảnh bìa Địa danh) và kích
 * thước đích sao cho cạnh dài ≤ giới hạn, không phóng to (mục 12, 13). Hàm thuần.
 */
export const TI_LE = { sanPham: 4 / 5, bia: 16 / 9 } as const;
export const CANH_DAI_TOI_DA = 2000;

export type KhungCat = { sx: number; sy: number; sw: number; sh: number; dw: number; dh: number };

export function tinhKhungCat(rong: number, cao: number, tiLe: number, canhDaiToiDa: number): KhungCat {
  let sw = rong;
  let sh = cao;
  if (rong / cao > tiLe) sw = Math.round(cao * tiLe);
  else sh = Math.round(rong / tiLe);
  const sx = Math.round((rong - sw) / 2);
  const sy = Math.round((cao - sh) / 2);
  const heSo = Math.min(1, canhDaiToiDa / Math.max(sw, sh));
  return { sx, sy, sw, sh, dw: Math.round(sw * heSo), dh: Math.round(sh * heSo) };
}

/** Alt tự sinh từ tên (admin sửa được). */
export function taoAlt(ten: string, viTri: number): string {
  const t = ten.trim() || "Ảnh sản phẩm";
  return viTri === 0 ? t : `${t} – ảnh ${viTri + 1}`;
}
