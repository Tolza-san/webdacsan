import { veIconChuD } from "@/lib/seo/anh-og";

// Biểu tượng khi thêm vào màn hình chính iOS; cũng dùng làm logo trong JSON-LD Organization (≥ 112px).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return veIconChuD(size.width);
}
