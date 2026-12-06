import { expect, test } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";
import { datGio, datHangCod, dienThongTinToiXemLai } from "./ho-tro/dat-don";
import { daDungMa, docDb, docDon } from "./ho-tro/db";

// Mã giảm giá qua giao diện admin (mục 3.2, 12): tạo mã giảm số tiền → khách áp mã ở thanh toán, đơn lưu đúng,
// lượt dùng tăng → admin Tắt mã thì khách nhập báo không tồn tại. Mã đã dùng không xoá được, khoá loại/giá trị.
const MA = `E2E${Date.now().toString(36).toUpperCase()}`.slice(0, 20);
const GIO = [{ dacSan: "me-xung-hue", quyCach: "hop-250g", soLuong: 1 }];

test.describe.configure({ mode: "serial" });

test("Tạo mã giảm 5.000đ: ô nhập báo lỗi khi sai, tạo xong thấy trong danh sách ở trạng thái Bật", async ({ page }) => {
  await dangNhapAdmin(page);
  await page.goto("/admin/ma-giam-gia/moi");
  // Gửi form trống: báo lỗi ở ô Mã, chưa tạo gì.
  await page.getByRole("button", { name: "Tạo mã" }).click();
  await expect(page.locator("#ma-loi")).toBeVisible();
  // Giá trị không phải bội số 1.000đ bị từ chối.
  await page.getByLabel(/^Mã\s*\*?$/).fill(MA);
  await page.getByLabel("Giảm số tiền").check();
  await page.getByLabel(/^Số tiền giảm \(đ\)/).fill("5500");
  await page.getByRole("button", { name: "Tạo mã" }).click();
  await expect(page.locator("#gia-tri-loi")).toBeVisible();
  expect(await docDb("SELECT id FROM ma_giam_gia WHERE ma = ?", [MA])).toHaveLength(0);

  await page.getByLabel(/^Số tiền giảm \(đ\)/).fill("5.000");
  await page.getByRole("button", { name: "Tạo mã" }).click();
  await page.waitForURL(/\/admin\/ma-giam-gia\/\d+$/);
  expect((await docDb("SELECT loai, gia_tri, trang_thai FROM ma_giam_gia WHERE ma = ?", [MA]))[0]).toMatchObject({ loai: "so_tien", gia_tri: 5000, trang_thai: "bat" });

  // Mã trùng bị chặn.
  await page.goto("/admin/ma-giam-gia/moi");
  await page.getByLabel(/^Mã\s*\*?$/).fill(MA.toLowerCase());
  await page.getByLabel("Giảm số tiền").check();
  await page.getByLabel(/^Số tiền giảm \(đ\)/).fill("5000");
  await page.getByRole("button", { name: "Tạo mã" }).click();
  await expect(page.locator("#ma-loi")).toBeVisible();
  expect(await docDb("SELECT id FROM ma_giam_gia WHERE ma = ?", [MA])).toHaveLength(1);

  await page.goto("/admin/ma-giam-gia");
  const dong = page.getByRole("row").filter({ hasText: MA });
  await expect(dong).toContainText("5.000");
  await expect(dong.getByRole("switch", { name: `Bật mã ${MA}` })).toBeChecked();
});

test("Khách áp mã vừa tạo ở thanh toán (gõ chữ thường): giảm 5.000đ, đơn lưu mã, lượt dùng tăng", async ({ page }) => {
  await datGio(page, GIO);
  await dienThongTinToiXemLai(page);
  const tomTat = page.getByRole("complementary");
  await tomTat.getByLabel("Mã giảm giá").fill(MA.toLowerCase());
  await tomTat.getByRole("button", { name: "Áp dụng" }).click();
  await expect(tomTat.getByText("Đã áp dụng mã")).toBeVisible();
  await expect(tomTat.getByText(`Giảm giá (${MA})`).locator("xpath=following-sibling::dd")).toHaveText(/-\s?5\.000/);

  const truoc = await daDungMa(MA);
  const { maDon } = await datHangCod(page);
  const don = await docDon(maDon);
  expect(don).toMatchObject({ tienHang: 45_000, tienGiam: 5_000 });
  expect(don.maGiamGia?.ma).toBe(MA);
  expect(await daDungMa(MA)).toBe(truoc + 1);
});

test("Mã đã có đơn dùng: khoá mã/loại/giá trị, không xoá được; Tắt mã thì khách nhập báo không tồn tại", async ({ page }) => {
  await dangNhapAdmin(page);
  await page.goto("/admin/ma-giam-gia");
  await page.getByRole("link", { name: MA, exact: true }).click();
  await expect(page.getByText("Mã này đã được dùng trong đơn hàng nên không đổi được mã")).toBeVisible();
  await expect(page.getByLabel(/^Mã\s*\*?$/)).toBeDisabled();
  await expect(page.getByLabel(/^Số tiền giảm \(đ\)/)).toBeDisabled();
  await expect(page.getByRole("button", { name: "Xoá" })).toHaveCount(0);

  // Tắt ngay ở danh sách.
  await page.goto("/admin/ma-giam-gia");
  const dong = page.getByRole("row").filter({ hasText: MA });
  await dong.getByRole("switch", { name: `Bật mã ${MA}` }).click();
  await expect(page.getByText(`Đã tắt mã ${MA}.`)).toBeVisible();
  expect((await docDb("SELECT trang_thai FROM ma_giam_gia WHERE ma = ?", [MA]))[0].trang_thai).toBe("tat");

  // Khách (cửa sổ ẩn danh, không dùng phiên admin) nhập mã đã tắt.
  const khach = await page.context().browser()!.newContext({ baseURL: "http://localhost:3100", locale: "vi-VN" });
  try {
    const t = await khach.newPage();
    await datGio(t, GIO);
    await dienThongTinToiXemLai(t);
    const tomTat = t.getByRole("complementary");
    await tomTat.getByLabel("Mã giảm giá").fill(MA);
    await tomTat.getByRole("button", { name: "Áp dụng" }).click();
    await expect(tomTat.getByRole("alert")).toContainText("Mã giảm giá không tồn tại.");
  } finally {
    await khach.close();
  }

  // Bật lại rồi sửa điều kiện (đơn tối thiểu): vẫn lưu được dù đã dùng.
  await dong.getByRole("switch", { name: `Bật mã ${MA}` }).click();
  await expect(page.getByText(`Đã bật mã ${MA}.`)).toBeVisible();
  await page.getByRole("link", { name: MA, exact: true }).click();
  await page.getByLabel("Đơn tối thiểu (đ)").fill("10000");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText("Đã lưu Mã giảm giá.")).toBeVisible();
  expect((await docDb("SELECT don_toi_thieu FROM ma_giam_gia WHERE ma = ?", [MA]))[0].don_toi_thieu).toBe(10_000);
});

test("Mã chưa dùng thì xoá được; không đặt tổng lượt nhỏ hơn số đã dùng", async ({ page }) => {
  const ma2 = `${MA.slice(0, 17)}XOA`;
  await dangNhapAdmin(page);
  await page.goto("/admin/ma-giam-gia/moi");
  await page.getByLabel(/^Mã\s*\*?$/).fill(ma2);
  await page.getByLabel("Miễn ship").check();
  await page.getByRole("button", { name: "Tạo mã" }).click();
  await page.waitForURL(/\/admin\/ma-giam-gia\/\d+$/);
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Xoá" }).click();
  await page.waitForURL(/\/admin\/ma-giam-gia$/);
  expect(await docDb("SELECT id FROM ma_giam_gia WHERE ma = ?", [ma2])).toHaveLength(0);

  // Mã MA đã dùng 1 lượt: tổng lượt tối đa 0 là không hợp lệ.
  const [{ id }] = await docDb("SELECT id FROM ma_giam_gia WHERE ma = ?", [MA]);
  await page.goto(`/admin/ma-giam-gia/${id}`);
  await page.getByLabel("Tổng lượt tối đa").fill("0");
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.locator("#tong-luot-loi")).toBeVisible();
});
