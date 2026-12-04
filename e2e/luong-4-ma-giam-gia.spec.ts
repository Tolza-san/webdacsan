import { expect, test } from "@playwright/test";
import { datGio, dienThongTinToiXemLai, datHangCod, soTu } from "./ho-tro/dat-don";
import { daDungMa, docDon } from "./ho-tro/db";

// Luồng 4 (mục 15.3): áp mã làm đơn mất miễn phí ship. Chỉ chạy desktop (cột tóm tắt dính bên phải).
// Giỏ: Cà phê Cầu Đất gói 1kg (420.000đ) + 2 Mè xửng Huế (2 × 45.000đ) = 510.000đ >= ngưỡng 500.000đ.
const GIO = [
  { dacSan: "ca-phe-cau-dat", quyCach: "goi-1kg", soLuong: 1 },
  { dacSan: "me-xung-hue", quyCach: "hop-250g", soLuong: 2 },
];

test("Áp GIAM30K làm tiền hàng dưới ngưỡng: cảnh báo mất miễn phí ship, đơn lưu đúng", async ({ page }) => {
  await datGio(page, GIO);
  await dienThongTinToiXemLai(page);
  const tomTat = page.getByRole("complementary");
  await expect(tomTat.getByText("Tiền hàng").locator("xpath=following-sibling::dd")).toHaveText(/510\.000/);
  await expect(tomTat.getByText("Miễn phí", { exact: true })).toBeVisible();

  await tomTat.getByLabel("Mã giảm giá").fill("giam30k");
  await tomTat.getByRole("button", { name: "Áp dụng" }).click();
  await expect(tomTat.getByText("Đã áp dụng mã")).toBeVisible();
  await expect(tomTat.getByText(/Lưu ý: sau khi áp mã, tiền hàng dưới ngưỡng miễn phí ship/)).toBeVisible();

  const giam = tomTat.getByText("Giảm giá (GIAM30K)").locator("xpath=following-sibling::dd");
  await expect(giam).toHaveText(/-\s?30\.000/);
  const ship = tomTat.getByText("Phí ship").locator("xpath=following-sibling::dd");
  await expect(ship).not.toHaveText("Miễn phí");
  const phiShip = soTu(await ship.innerText());
  expect(phiShip).toBeGreaterThan(0);
  const tong = tomTat.getByText("Tổng", { exact: true }).locator("xpath=following-sibling::dd");
  await expect(tong).toHaveText(new RegExp(String(510_000 - 30_000 + phiShip).replace(/\B(?=(\d{3})+(?!\d))/g, "\\.")));

  const truoc = await daDungMa("GIAM30K");
  const { maDon } = await datHangCod(page);
  const don = await docDon(maDon);
  expect(don).toMatchObject({ tienHang: 510_000, tienGiam: 30_000, phiShip, tongTien: 510_000 - 30_000 + phiShip });
  expect(don.maGiamGia?.ma).toBe("GIAM30K");
  expect(await daDungMa("GIAM30K")).toBe(truoc + 1);
});

test("Mã HETHAN: báo hết hạn và chặn nút Đặt hàng", async ({ page }) => {
  await datGio(page, GIO);
  await dienThongTinToiXemLai(page);
  const tomTat = page.getByRole("complementary");
  await tomTat.getByLabel("Mã giảm giá").fill("HETHAN");
  await tomTat.getByRole("button", { name: "Áp dụng" }).click();
  await expect(tomTat.getByRole("alert")).toContainText("Mã giảm giá đã hết hạn.");

  await page.getByRole("checkbox", { name: /Tôi đồng ý với\s+Điều khoản giao dịch chung/ }).check();
  await page.getByRole("checkbox", { name: /Tôi đồng ý cho Cửa hàng xử lý dữ liệu cá nhân/ }).check();
  await expect(page.getByRole("button", { name: /^Đặt hàng/ })).toBeDisabled();

  // Bỏ mã thì đặt được lại.
  await tomTat.getByRole("button", { name: "Bỏ mã" }).click();
  await expect(page.getByRole("button", { name: /^Đặt hàng/ })).toBeEnabled();
});
