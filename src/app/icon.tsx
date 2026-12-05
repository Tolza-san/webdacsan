import { veIconChuD } from "@/lib/seo/anh-og";

// Favicon theo mục 14: chữ "Đ" màu vàng đồng trên ô đỏ sơn mài. Sinh một lần lúc build.
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return veIconChuD(size.width);
}
