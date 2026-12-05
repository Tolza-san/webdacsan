/** Hàm thuần dùng cho Tài khoản khách (mục 8): đường quay lại sau đăng nhập, IP trong Bản ghi đồng ý. */

export const MAC_DINH_QUAY_LAI = "/tai-khoan";

/**
 * Chỉ nhận đường dẫn tương đối trong web (bắt đầu bằng "/", không phải "//" hay "/\"),
 * để `?tiep=` không thành open redirect. Sai thì về /tai-khoan.
 */
export function duongQuayLaiAnToan(tiep: string | string[] | null | undefined): string {
  const s = Array.isArray(tiep) ? tiep[0] : tiep;
  if (typeof s !== "string" || s.length === 0 || s.length > 500) return MAC_DINH_QUAY_LAI;
  if (!s.startsWith("/") || s.startsWith("//") || s.startsWith("/\\")) return MAC_DINH_QUAY_LAI;
  // Ký tự điều khiển, khoảng trắng hoặc "\" có thể bị trình duyệt hiểu khác.
  if (/[\s\\\u0000-\u001f\u007f]/.test(s)) return MAC_DINH_QUAY_LAI;
  return s;
}

/**
 * IP lưu trong Bản ghi đồng ý. Không lấy phần tử đầu của x-forwarded-for (khách tự đặt được):
 * ưu tiên header do nền tảng ghi (Vercel), rồi x-real-ip, rồi phần tử cuối do proxy gần nhất thêm vào.
 */
export function ipTinCay(h: Pick<Headers, "get">): string | null {
  const ip =
    h.get("x-vercel-forwarded-for")?.trim() ||
    h.get("x-real-ip")?.trim() ||
    h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
    null;
  return ip ? ip.slice(0, 45) : null;
}
