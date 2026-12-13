import { devices, expect, test } from "@playwright/test";

// Màn hình đầu trang chủ: dải lợi ích (số tiền từ Cấu hình mẫu: ship từ 20.000đ, miễn phí từ 500.000đ)
// và tiêu đề Danh mục đầu ló vào màn hình đầu để khách biết còn nội dung bên dưới.

test("máy tính 1440×900: dải lợi ích ở đầu trang, tiêu đề Danh mục đầu ló vào màn hình đầu", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const loiIch = page.getByRole("list", { name: "Lợi ích khi mua" });
  await expect(loiIch.getByRole("listitem")).toHaveText([/^Ship từ 20\.000/, /^Miễn phí ship từ 500\.000/, "Kiểm hàng khi nhận"]);
  // Một hàng: cả dải cao không quá 48px.
  expect((await loiIch.boundingBox())!.height).toBeLessThanOrEqual(48);

  const tieuDe = page.locator("h2:visible");
  await expect(tieuDe.first()).toHaveText("Hộp quà biếu");
  // Tiêu đề kế tiếp (Danh mục đầu) bắt đầu trong màn hình đầu, chừa ít nhất 24px để thấy rõ.
  const dau = (await tieuDe.nth(1).boundingBox())!;
  expect(dau.y).toBeLessThan(900 - 24);
});

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("dải lợi ích 3 cột không tràn ngang, mỗi ý tối đa 2 dòng", async ({ page }) => {
    await page.goto("/");
    const y = page.getByRole("list", { name: "Lợi ích khi mua" }).getByRole("listitem");
    await expect(y).toHaveCount(3);
    const hop = await Promise.all((await y.all()).map((e) => e.boundingBox()));
    // Cùng một hàng (cùng mép trên), mỗi ý = icon 16px + tối đa 2 dòng chữ 12px (≈ 52px).
    for (const h of hop) {
      expect(Math.abs(h!.y - hop[0]!.y)).toBeLessThanOrEqual(1);
      expect(h!.height).toBeLessThanOrEqual(54);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});
