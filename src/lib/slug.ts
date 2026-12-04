/** Slug dùng trong URL: chữ thường không dấu, số, nối bằng một gạch ngang. */
export const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const SLUG_DAI_TOI_DA = 80;

export const laSlug = (s: string) => SLUG_REGEX.test(s);

/** Bỏ dấu tiếng Việt (kể cả đ/Đ) và chuyển về chữ thường; dùng cho slug và tìm kiếm. */
export function boDau(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

/** Sinh slug từ tên tiếng Việt, ví dụ "Bánh pía Sóc Trăng" → "banh-pia-soc-trang". Có thể rỗng. */
export function taoSlug(ten: string): string {
  return boDau(ten)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_DAI_TOI_DA)
    .replace(/-+$/, "");
}
