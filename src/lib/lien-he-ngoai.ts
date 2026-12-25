import { chuanHoaSdt } from "@/lib/sdt";

/**
 * Link Zalo và Facebook của Cửa hàng (Cài đặt → Cửa hàng). Admin nhập gọn, lưu dạng https://… chuẩn.
 * Chỉ là đường link thường: không nhúng mã hay plugin của Zalo/Facebook vào trang.
 * Trả "" khi để trống, null khi không hợp lệ.
 */

const HOST_FACEBOOK = new Set(["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com", "fb.com", "www.fb.com", "m.me", "fb.me"]);

/** Đọc link có hoặc không có "https://"; chỉ nhận http(s), có đường dẫn sau tên miền. */
function docLink(nhap: string): URL | null {
  const co = /^https?:\/\//i.test(nhap) ? nhap : `https://${nhap}`;
  if (/\s/.test(co) || !URL.canParse(co)) return null;
  const url = new URL(co);
  return url.pathname.length > 1 ? url : null;
}

/** SĐT Zalo (→ https://zalo.me/<SĐT>) hoặc link zalo.me/… (Zalo cá nhân hoặc Zalo OA). */
export function chuanHoaZalo(nhap: string): string | null {
  const s = nhap.trim();
  if (s === "") return "";
  const sdt = chuanHoaSdt(s);
  if (sdt) return `https://zalo.me/${sdt}`;
  const url = docLink(s);
  if (!url || url.hostname.toLowerCase() !== "zalo.me") return null;
  return `https://zalo.me${url.pathname.replace(/\/+$/, "")}`;
}

/** Link fanpage facebook.com/… hoặc Messenger m.me/…; giữ tên miền và đường dẫn, bỏ tham số theo dõi. */
export function chuanHoaFacebook(nhap: string): string | null {
  const s = nhap.trim();
  if (s === "") return "";
  const url = docLink(s);
  const host = url?.hostname.toLowerCase();
  if (!url || !host || !HOST_FACEBOOK.has(host)) return null;
  // Trang dạng profile.php?id=… cần giữ id; các tham số khác (fbclid, ref…) bỏ đi.
  const id = url.pathname === "/profile.php" ? url.searchParams.get("id") : null;
  return `https://${host}${url.pathname.replace(/\/+$/, "")}${id ? `?id=${encodeURIComponent(id)}` : ""}`;
}
