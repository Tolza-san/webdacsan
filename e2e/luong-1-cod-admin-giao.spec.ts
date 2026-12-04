import { expect, test } from "@playwright/test";
import { dangNhapAdmin, moDonTrongAdmin } from "./ho-tro/admin";
import { khachDatDon } from "./ho-tro/dat-don";

// Luồng 1 (mục 15.3): COD → admin xác nhận → nhập Mã vận đơn → Đã giao → Đã thanh toán.
// Chạy ở cả desktop và mobile.
test("COD: khách đặt, admin xác nhận, giao hàng, đã giao và đã thanh toán", async ({ page }) => {
  const { maDon, url } = await khachDatDon(page);

  await expect(page.getByText("Chờ xác nhận", { exact: true })).toBeVisible();
  await expect(page.getByText("Chưa thanh toán", { exact: true })).toBeVisible();

  await dangNhapAdmin(page);
  await moDonTrongAdmin(page, maDon);

  await page.getByRole("button", { name: "Xác nhận đơn" }).click();
  await expect(page.getByText("Đang chuẩn bị", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Giao cho hãng vận chuyển" }).click();
  const hop = page.getByRole("dialog", { name: "Giao cho hãng vận chuyển" });
  await hop.getByLabel("Mã vận đơn").fill(`E2E${Date.now()}`);
  await hop.getByRole("button", { name: "Xác nhận đang giao" }).click();
  await expect(page.getByText("Đang giao", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Đã giao", exact: true }).click();
  // Nút "Đã giao" biến mất khi đơn đã sang Đã giao; nhật ký cũng có chữ này nên lấy phần tử đầu (huy hiệu).
  await expect(page.getByRole("button", { name: "Đã giao", exact: true })).toHaveCount(0);
  await expect(page.getByText("Đã giao", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Đã thanh toán", { exact: true }).first()).toBeVisible();

  // Khách thấy trạng thái mới trên trang đơn.
  await page.goto(url);
  await expect(page.getByText("Đã giao", { exact: true })).toBeVisible();
  await expect(page.getByText("Đã thanh toán", { exact: true })).toBeVisible();

  // Email xác nhận đơn nằm trong hộp thư dev (cần đăng nhập admin, đã có).
  await page.goto("/dev/hop-thu");
  const thu = page.locator("summary").filter({ hasText: maDon }).filter({ hasText: "don_moi" }).filter({ hasText: "email" });
  await expect(thu.first()).toBeVisible();
  await expect(thu.first()).toContainText("khach.e2e@example.com");
});
