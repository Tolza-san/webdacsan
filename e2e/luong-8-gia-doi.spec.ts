import { expect, test } from "@playwright/test";
import { datGio, dienThongTinToiXemLai, soTu } from "./ho-tro/dat-don";
import { datGiaBan, demDon, giaBan } from "./ho-tro/db";

// Luồng 8 (mục 15.3): giá đổi giữa chừng → đơn không được tạo, về bước Xem lại với thông báo thay đổi.
//
// Dùng một Quy cách riêng (không test nào khác dùng) vì khôi phục giá thẳng trong DB không làm mới
// danh mục hàng đang cache ở server; Quy cách dùng chung sẽ hiện giá cũ ở các test sau. Mức tăng ngẫu nhiên
// để lần chạy lặp không trùng với giá cache còn sót từ lần trước.
const DAC_SAN = "tra-tan-cuong-thai-nguyen";
const QUY_CACH = "goi-100g";
test("Giá đổi sau khi khách xem lại: không tạo đơn, hiện thông báo giá đã đổi", async ({ page }) => {
  const giaCu = await giaBan(DAC_SAN, QUY_CACH);
  const giaMoi = giaCu + 1_000 * (1 + Math.floor(Math.random() * 90));
  await datGio(page, [{ dacSan: DAC_SAN, quyCach: QUY_CACH, soLuong: 1 }]);
  await dienThongTinToiXemLai(page);
  await page.getByRole("checkbox", { name: /Tôi đồng ý với\s+Điều khoản giao dịch chung/ }).check();
  await page.getByRole("checkbox", { name: /Tôi đồng ý cho Cửa hàng xử lý dữ liệu cá nhân/ }).check();
  const nut = page.getByRole("button", { name: /^Đặt hàng/ });
  await expect(nut).toBeEnabled();
  const soDon = await demDon();

  try {
    await datGiaBan(giaMoi, DAC_SAN, QUY_CACH);
    await nut.click();

    const canh = page.getByRole("alert").filter({ hasText: "Đơn chưa được đặt vì có thay đổi" });
    await expect(canh).toContainText("giá đã đổi");
    await expect(canh).toContainText(`thành ${String(giaMoi).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`);
    await expect(page).toHaveURL(/\/thanh-toan$/);
    expect(await demDon()).toBe(soDon);

    // Số liệu mới được làm mới rồi khách đặt lại được với giá mới.
    await expect(async () => {
      await expect(page.getByRole("complementary").getByText("Tiền hàng").locator("xpath=following-sibling::dd")).toBeVisible({ timeout: 1_000 });
      expect(soTu(await page.getByRole("complementary").getByText("Tiền hàng").locator("xpath=following-sibling::dd").innerText())).toBe(giaMoi);
    }).toPass({ timeout: 8_000 });
    await nut.click();
    await page.waitForURL(/\/don-hang\/[^/]+$/);
    expect(await demDon()).toBe(soDon + 1);
    await expect(page.getByText(String(giaMoi).replace(/\B(?=(\d{3})+(?!\d))/g, ".")).first()).toBeVisible();
  } finally {
    await datGiaBan(giaCu, DAC_SAN, QUY_CACH);
  }
  expect(await giaBan(DAC_SAN, QUY_CACH)).toBe(giaCu);
});
