/** Mô tả cho thẻ meta: bỏ Markdown đơn giản, gộp khoảng trắng, cắt khoảng 160 ký tự ở ranh giới từ (mục 13). */
export function catMoTa(van: string, toiDa = 160): string {
  const tron = van.replace(/[#*_>`[\]()]/g, "").replace(/\s+/g, " ").trim();
  if (tron.length <= toiDa) return tron;
  const cat = tron.slice(0, toiDa - 1);
  return `${cat.slice(0, Math.max(cat.lastIndexOf(" "), toiDa / 2))}…`;
}

/** Ảnh OG mặc định: route `src/app/opengraph-image.tsx` (tên + khẩu hiệu cửa hàng). */
export const ANH_OG_MAC_DINH = { url: "/opengraph-image", width: 1200, height: 630, alt: "Ảnh giới thiệu cửa hàng" };

/**
 * openGraph cho một trang (mục 13): type, url (đường dẫn canonical; metadataBase của layout gốc
 * làm nó thành tuyệt đối) và ảnh. Trang đặt `openGraph` thì thay hẳn openGraph kế thừa, kể cả
 * ảnh OG mặc định của `src/app/opengraph-image.tsx`, nên khi không có ảnh riêng phải ghi lại ảnh đó.
 * `anh: null` = bỏ hẳn khoá `images` để ảnh `opengraph-image` cùng segment (thẻ Đặc sản/Hộp quà) được dùng.
 */
export function openGraphTrang(duongDan: string, anh?: { url: string; alt: string } | null) {
  if (anh === null) return { type: "website" as const, url: duongDan };
  return { type: "website" as const, url: duongDan, images: [anh ?? ANH_OG_MAC_DINH] };
}
