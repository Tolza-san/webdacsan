import { devices, expect, test } from "@playwright/test";
import { datGio } from "./ho-tro/dat-don";
import { SLUG_DAC_SAN, SLUG_QUY_CACH } from "./ho-tro/db";

// Giao diện điện thoại (mẫu M2): thanh tab cố định ở đáy điều hướng được, huy hiệu giỏ đếm số món;
// trang Giỏ có nút Thanh toán dính đáy (nằm trên thanh tab). Spec chạy ở cỡ Pixel 7 trong project desktop.
const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
test.use(pixel7);

test("Điện thoại: thanh tab đáy điều hướng, ẩn ở trang thanh toán; giỏ có nút Thanh toán dính đáy", async ({ page }) => {
  await page.goto("/");
  const tab = page.getByRole("navigation", { name: "Điều hướng" });
  await expect(tab).toBeVisible();
  await expect(tab.getByRole("link")).toHaveCount(5);
  // Header máy tính ẩn, thanh tab nằm sát đáy khung nhìn.
  await expect(page.getByRole("navigation", { name: "Danh mục chính" })).toBeHidden();
  const khung = page.viewportSize()!;
  const hop = (await tab.boundingBox())!;
  expect(Math.round(hop.y + hop.height)).toBe(khung.height);

  const diTab = async (ten: string, url: RegExp) => {
    await tab.getByRole("link", { name: ten }).click();
    await page.waitForURL(url);
    await expect(tab.getByRole("link", { name: ten })).toHaveAttribute("aria-current", "page");
  };
  await diTab("Hộp quà", /\/hop-qua$/);
  await diTab("Địa danh", /\/dia-danh$/);
  await diTab("Giỏ", /\/gio-hang$/);
  await diTab("Tài khoản", /\/tai-khoan/); // chưa đăng nhập: chuyển tới đăng nhập, vẫn thuộc nhóm Tài khoản
  await diTab("Trang chủ", /\/$/);

  // Giỏ trống: không có nút Thanh toán.
  await page.goto("/gio-hang");
  await expect(page.getByText("Giỏ đang trống.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Thanh toán" })).toHaveCount(0);

  // Thêm một món: huy hiệu giỏ có số, nút Thanh toán dính đáy ngay trên thanh tab và vẫn thấy khi cuộn.
  await datGio(page, [{ dacSan: SLUG_DAC_SAN, quyCach: SLUG_QUY_CACH, soLuong: 2 }]);
  await page.reload();
  const thanhToan = page.getByRole("link", { name: "Thanh toán" });
  await expect(thanhToan).toBeVisible();
  await expect(tab.getByRole("link", { name: /Giỏ/ })).toContainText("2");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(thanhToan).toBeInViewport();
  const nut = (await thanhToan.boundingBox())!;
  const tabBox = (await tab.boundingBox())!;
  expect(nut.y + nut.height).toBeLessThanOrEqual(tabBox.y + 1); // nút nằm trên thanh tab, không bị đè

  // Sang thanh toán: thanh tab ẩn đi (bước đặt hàng cần toàn màn hình).
  await thanhToan.click();
  await page.waitForURL(/\/thanh-toan$/);
  await expect(tab).toHaveCount(0);
});
