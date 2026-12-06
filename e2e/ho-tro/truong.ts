import type { Page } from "@playwright/test";

/**
 * Ô trong form admin theo nhãn. Nhãn của ô bắt buộc có thêm dấu * (aria-hidden) nên `getByLabel(ten, { exact: true })`
 * không khớp; dùng regex khớp nguyên nhãn, cho phép dấu * ở cuối.
 * Chỉ lấy ô đang hiện: ngay sau khi tạo mới, form tạo cũ còn nằm ẩn trong DOM một lúc nên có thể có 2 ô cùng nhãn.
 */
export function nhan(page: Page, ten: string) {
  const thoat = ten.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return page.getByLabel(new RegExp(`^${thoat}\\s*\\*?$`)).filter({ visible: true });
}
