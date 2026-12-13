import nguon from "./anh-that.json";

/**
 * Ảnh thật (Unsplash/Pexels) của dữ liệu mẫu. Món/Địa danh có trong đây dùng ảnh `.webp` do
 * `pnpm data:anh-that` dựng; còn lại dùng ảnh giữ chỗ `.svg`. Hộp quà có ảnh ghép `.webp` khi mọi
 * món trong hộp đều có ảnh thật.
 */
export type NguonAnh = {
  /** Trang ảnh trên Unsplash/Pexels (ghi công trong CREDITS.md). */
  trang: string;
  /** URL tải ảnh gốc. */
  tai: string;
  tac_gia: string;
  nguon: "unsplash" | "pexels";
  /** Ảnh chỉ gần đúng món/vùng thì ghi rõ (hiện trong CREDITS.md). */
  ghiChu?: string;
  /** Vị trí giữ lại khi cắt (sharp: "centre", "north", "south"…); mặc định tự chọn vùng nổi bật. */
  viTri?: string;
};

export const ANH_THAT = nguon as { "dac-san": Record<string, NguonAnh>; "dia-danh": Record<string, NguonAnh> };

export const coAnhThat = (loai: "dac-san" | "dia-danh", slug: string) => slug in ANH_THAT[loai];
