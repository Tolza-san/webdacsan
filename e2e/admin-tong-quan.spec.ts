import { expect, test } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";
import { khachDatDon } from "./ho-tro/dat-don";

// Tổng quan (mục 12): Việc cần xử lý dẫn tới danh sách đã lọc; seed có Quy cách sắp hết.
test("Tổng quan: đơn COD mới hiện trong Việc cần xử lý, bấm vào ra danh sách đã lọc", async ({ page }) => {
  const { maDon } = await khachDatDon(page);

  await dangNhapAdmin(page);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Việc cần xử lý" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Doanh thu" })).toBeVisible();

  // Seed có sẵn Quy cách sắp hết và hết hàng (mục 15.2).
  const sapHet = page.locator("section", { has: page.getByRole("heading", { name: "Sắp hết hàng" }) });
  await expect(sapHet.getByRole("row").nth(1)).toBeVisible();

  const oCod = page.getByRole("link", { name: /COD chờ xác nhận/ });
  await expect(oCod).not.toContainText(/^COD chờ xác nhận0$/);
  await oCod.click();
  await expect(page).toHaveURL(/\/admin\/don-hang\?tab=cho_xac_nhan/);
  await expect(page.getByRole("link", { name: maDon, exact: true })).toBeVisible();
});
