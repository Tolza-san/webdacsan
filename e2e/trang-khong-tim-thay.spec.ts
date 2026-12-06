import { expect, test } from "@playwright/test";

// Trang không tồn tại: nội dung "Không tìm thấy trang" của cửa hàng, noindex, và mã 404 thật ngay lần đầu.
// Slug lạ ở /dac-san, /hop-qua, /danh-muc, /dia-danh bị Proxy chặn trước khi render (với Cache Components,
// notFound() trong trang chạy sau khi khung trang mã 200 đã gửi). Mỗi lần thử dùng slug ngẫu nhiên mới để luôn là "lần đầu".
const GOC = ["/dac-san/", "/hop-qua/", "/danh-muc/", "/dia-danh/"];
const moi = () => `khong-co-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

for (const goc of GOC) {
  test(`${goc}<slug lạ>: 404 ngay lần đầu, hiện trang không tìm thấy của cửa hàng và noindex`, async ({ page }) => {
    const res = await page.goto(goc + moi());
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Không tìm thấy trang" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Về trang chủ" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  });
}

test("slug lạ trả 404 cả lần đầu lẫn lần sau (request thẳng, không qua trình duyệt)", async ({ request }) => {
  for (const goc of GOC) {
    const duongDan = goc + moi();
    expect((await request.get(duongDan)).status(), duongDan).toBe(404);
    expect((await request.get(duongDan)).status(), duongDan).toBe(404);
  }
});

test("slug đang có vẫn trả 200", async ({ request }) => {
  expect((await request.get("/dac-san/me-xung-hue")).status()).toBe(200);
});

test("đường dẫn không có route: 404 thật, có khung cửa hàng", async ({ page }) => {
  const res = await page.goto("/trang-khong-co-that/con-nua");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Không tìm thấy trang" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Bỏ qua tới nội dung" })).toBeAttached();
});
