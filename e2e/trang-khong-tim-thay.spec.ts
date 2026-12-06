import { expect, test } from "@playwright/test";

// Trang không tồn tại (slug lạ) ở các route động: nội dung "Không tìm thấy trang" + noindex (đang đúng).
// LỖI ĐÃ BIẾT: lần đầu mở một URL lạ, /dac-san/[slug], /hop-qua/[slug], /danh-muc/[slug], /dia-danh/[slug] trả HTTP 200 (soft 404)
// vì notFound() chạy trong <Suspense> sau khi đã bắt đầu stream; các lần sau mới trả 404 (đã cache). Bộ máy tìm kiếm thấy 200 ở
// lần đầu (được giảm nhẹ nhờ noindex). Mỗi URL thử dùng slug ngẫu nhiên mới để luôn là "lần đầu".
// Test mã trạng thái dùng test.fail(): khi sửa xong (trả 404 ngay lần đầu) nó báo đỏ để gỡ test.fail.
const GOC = ["/dac-san/", "/hop-qua/", "/danh-muc/", "/dia-danh/"];
const moi = () => `khong-co-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

for (const goc of GOC) {
  test(`${goc}<slug lạ>: hiện trang không tìm thấy và noindex`, async ({ page }) => {
    await page.goto(goc + moi());
    await expect(page.getByRole("heading", { level: 1, name: "Không tìm thấy trang" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Về trang chủ" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  });

  test(`${goc}<slug lạ>: lần thứ hai trả 404`, async ({ request }) => {
    const duongDan = goc + moi();
    await request.get(duongDan);
    expect((await request.get(duongDan)).status()).toBe(404);
  });
}

test("slug lạ trả HTTP 404 ngay lần đầu (hiện là 200: soft 404)", async ({ request }) => {
  test.fail(true, "Soft 404 ở lần mở đầu tiên: notFound() trong Suspense khi đã stream");
  for (const goc of GOC) expect((await request.get(goc + moi())).status(), goc).toBe(404);
});

test("đường dẫn không có route trả 404 thật", async ({ request }) => {
  expect((await request.get("/trang-khong-co-that")).status()).toBe(404);
});
