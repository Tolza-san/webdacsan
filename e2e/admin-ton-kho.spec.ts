import { expect, test } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";
import { tonKho } from "./ho-tro/db";

// Tồn kho (mục 3.3): admin nhập hàng, số tồn kho đổi và có dòng trong Nhật ký tồn kho.
// Dùng Quy cách riêng (Cà phê Cầu Đất · Gói 1kg), không đụng hàng mà các luồng đặt đơn dùng.
test("nhập hàng ở trang Tồn kho: tồn kho tăng, nhật ký ghi số cũ → mới và ghi chú", async ({ page }) => {
  const truoc = await tonKho("ca-phe-cau-dat", "goi-1kg");
  await dangNhapAdmin(page);
  await page.goto("/admin/ton-kho");
  const ten = "Cà phê Arabica Cầu Đất · Gói 1kg";
  await page.getByRole("button", { name: `Điều chỉnh tồn kho ${ten}` }).click();
  const hop = page.getByRole("dialog");
  await hop.getByLabel("Nhập hàng (cộng thêm)").check();
  await hop.getByLabel("Số lượng nhập").fill("5");
  await expect(hop.getByText(`${truoc} → ${truoc + 5}`)).toBeVisible();
  await hop.getByLabel(/Ghi chú/).fill("Lô e2e");
  await hop.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText(`Đã cập nhật: ${ten} còn ${truoc + 5}.`)).toBeVisible();
  expect(await tonKho("ca-phe-cau-dat", "goi-1kg")).toBe(truoc + 5);

  const dong = page.locator("#nhat-ky").getByRole("row").filter({ hasText: "Lô e2e" });
  await expect(dong).toContainText("Nhập hàng");
  await expect(dong).toContainText(`${truoc} → ${truoc + 5}`);
});
