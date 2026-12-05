import { expect, test } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";
import { khachDatDon } from "./ho-tro/dat-don";

// Màn Khách hàng (mục 12): khách vừa đặt hiện trong danh sách; "Xem các đơn" ra danh sách đơn
// đã lọc theo email. Dùng email riêng cho test này, không sửa dữ liệu seed dùng chung.
test("admin xem danh sách khách và các đơn của một khách", async ({ page }) => {
  const email = `khach.kh.${Date.now()}@example.com`;
  const { maDon } = await khachDatDon(page, "cod", email);

  await dangNhapAdmin(page);
  await page.goto(`/admin/khach-hang?q=${encodeURIComponent(email)}`);

  const dong = page.getByRole("row").filter({ hasText: email });
  await expect(dong).toHaveCount(1);
  await expect(dong.getByRole("cell", { name: "1", exact: true })).toBeVisible(); // Số đơn

  await dong.getByRole("link", { name: `Xem các đơn của ${email}` }).click();
  await expect(page).toHaveURL(/\/admin\/don-hang\?.*tab=tat_ca/);
  await expect(page.getByRole("link", { name: maDon })).toBeVisible();
});
