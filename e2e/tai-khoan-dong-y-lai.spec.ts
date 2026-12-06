import { expect, test } from "@playwright/test";
import { dangNhapAdmin, OTP_LOCAL } from "./ho-tro/admin";
import { banGhiKhuyenMai, demDongYTaiKhoan, thuMoiNhat } from "./ho-tro/db";

// Tài khoản khách nâng cao (mục 8, 10.2): bật/tắt nhận khuyến mãi ở Hồ sơ ghi Bản ghi đồng ý;
// admin xuất bản Điều khoản mới thì khách đã đăng nhập phải đồng ý lại; xoá tài khoản bằng mã OTP.
// LƯU Ý: test này xuất bản phiên bản mới của trang Điều khoản (đổi dữ liệu dùng chung), nên đặt
// tên file xếp sau các spec khác. Chỉ gửi OTP đăng nhập một lần (Better Auth giới hạn tần suất).
test("Hồ sơ: bật/tắt khuyến mãi ghi đồng ý; Điều khoản đổi thì hỏi lại; xoá tài khoản bằng mã", async ({ page, browser }) => {
  const email = `khach.dongy.${Date.now()}@example.com`;

  // Đăng nhập OTP lần đầu rồi đồng ý bắt buộc (không tick khuyến mãi).
  await page.goto("/tai-khoan/dang-nhap");
  const oEmail = page.getByLabel("Email", { exact: true });
  const oMa = page.getByLabel("Mã đăng nhập");
  await expect(async () => {
    if (await oMa.isVisible()) return;
    await oEmail.fill(email);
    await page.getByRole("button", { name: "Gửi mã" }).click();
    await expect(oMa).toBeVisible({ timeout: 3_000 });
  }).toPass();
  await oMa.fill(OTP_LOCAL);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL(/\/tai-khoan\/dong-y/);
  await page.getByRole("checkbox", { name: /Tôi đồng ý với\s+Điều khoản giao dịch chung/ }).check();
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await page.waitForURL(/\/tai-khoan$/);
  expect(await demDongYTaiKhoan(email)).toBe(2);
  expect(await banGhiKhuyenMai(email)).toEqual([]);

  // Hồ sơ: công tắc khuyến mãi đang tắt → bật → ghi một Bản ghi đồng ý khuyen_mai (dongY = true).
  await page.goto("/tai-khoan/ho-so");
  const congTac = page.getByRole("switch", { name: "Tôi muốn nhận email khuyến mãi" });
  await expect(congTac).not.toBeChecked();
  await expect(page.getByText("Đang không nhận.")).toBeVisible();
  await expect(async () => {
    await congTac.check();
    await expect.poll(() => banGhiKhuyenMai(email), { timeout: 2_000 }).toEqual([true]);
  }).toPass();
  await page.reload();
  await expect(congTac).toBeChecked();
  await expect(page.getByText(/^Đang nhận\./)).toBeVisible();

  // Tắt lại → thêm Bản ghi dongY = false (giữ lịch sử, không xoá bản ghi cũ).
  await congTac.uncheck();
  await expect.poll(() => banGhiKhuyenMai(email)).toEqual([true, false]);
  await page.reload();
  await expect(congTac).not.toBeChecked();

  // Admin (phiên riêng) xuất bản phiên bản mới của Điều khoản giao dịch chung.
  const ctxAdmin = await browser.newContext({ baseURL: test.info().project.use.baseURL, locale: "vi-VN" });
  try {
    const admin = await ctxAdmin.newPage();
    await dangNhapAdmin(admin);
    await admin.goto("/admin/chinh-sach/dieu-khoan");
    const o = admin.getByRole("textbox").first();
    await o.fill(`${await o.inputValue()}\n\nCập nhật e2e ${Date.now()}`);
    const nut = admin.getByRole("button", { name: /Xuất bản phiên bản \d+/ });
    await expect(nut).toBeEnabled();
    await nut.click();
    await expect(admin.getByRole("dialog")).toContainText("Khách có tài khoản sẽ phải đồng ý lại");
    await admin.getByRole("dialog").getByRole("button", { name: /^Xuất bản$/ }).click();
    await expect(admin.getByText(/Đã xuất bản phiên bản \d+/)).toBeVisible();
  } finally {
    await ctxAdmin.close();
  }

  // Khách mở tài khoản: bị chuyển tới trang đồng ý lại, chỉ có ô bắt buộc.
  const truocHoiLai = await demDongYTaiKhoan(email);
  await page.goto("/tai-khoan");
  await page.waitForURL(/\/tai-khoan\/dong-y\?tiep=%2Ftai-khoan$/);
  await expect(page.getByRole("heading", { level: 1, name: "Điều khoản đã cập nhật" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /nhận email khuyến mãi/ })).toHaveCount(0);
  // Cả trang Hồ sơ cũng bị chặn tới khi đồng ý.
  await page.goto("/tai-khoan/ho-so");
  await page.waitForURL(/\/tai-khoan\/dong-y/);

  await page.getByRole("checkbox", { name: /Tôi đồng ý với\s+Điều khoản giao dịch chung/ }).check();
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await page.waitForURL(/\/tai-khoan\/ho-so$/);
  expect(await demDongYTaiKhoan(email)).toBeGreaterThan(truocHoiLai);
  // Đồng ý lại không thu hồi lựa chọn khuyến mãi (đang tắt vẫn tắt).
  expect(await banGhiKhuyenMai(email)).toEqual([true, false]);
  await page.goto("/tai-khoan");
  await expect(page.getByRole("heading", { level: 1, name: "Đơn hàng" })).toBeVisible();

  // Xoá tài khoản bằng mã: sai mã bị từ chối, đúng mã thì xoá.
  await page.goto("/tai-khoan/xoa");
  const oMaXoa = page.getByLabel("Mã xác nhận");
  await expect(async () => {
    if (await oMaXoa.isVisible()) return;
    await page.getByRole("button", { name: "Gửi mã xác nhận" }).click();
    await expect(oMaXoa).toBeVisible({ timeout: 3_000 });
  }).toPass();
  await expect.poll(async () => (await thuMoiNhat(email, "xoa_tai_khoan"))?.noiDungText ?? "").toContain(OTP_LOCAL);
  await oMaXoa.fill("111111");
  await page.getByRole("button", { name: "Xoá vĩnh viễn tài khoản" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/tai-khoan\/xoa$/);
  await oMaXoa.fill(OTP_LOCAL);
  await page.getByRole("button", { name: "Xoá vĩnh viễn tài khoản" }).click();
  await page.waitForURL(/\/tai-khoan\/da-xoa$/);
  expect(await demDongYTaiKhoan(email)).toBe(0);
  await page.goto("/tai-khoan");
  await page.waitForURL(/\/tai-khoan\/dang-nhap/);
});
